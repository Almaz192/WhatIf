// Shot 1: the passer-by seen from ant size (owned by shots1.tsx). Two <GiantShoe> sneakers (cast) without their stock
// rigid trouser tube, driven by the footsteps of shots1_plan (swing, heel strike, planted, walking on), plus jointed
// denim legs (two-bone IK ankle -> knee -> hip), hips, a jacket, arms and a head ~600 AU up, which the camera reaches
// when it tilts up the leg into the haze. <StompDust> kicks up a ring of concrete dust where each sole lands.
// Render-safety: geometry / materials / textures are made in useMemo; every matrix, colour and uniform is written
// during render from the frame.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { GiantShoe } from "../../cast";
import { canvasTex, rand } from "../../cast/bug";
import { NOINK } from "../../engine/ink";
import { untone } from "../../engine/tone";
import { V3 } from "../../world/util";
import { loadHDR, useAsset } from "../../engine/assets";
import { STREET_HDRI, STREET_HDRI_ROT } from "../../world/lights";
import { MOODS } from "../../world/moods";
import { FEET, FootState, footAt, GDIR, GIANT_ROT, STOMPS } from "./shots1_plan";

const S = 350;                                  // the passer-by is a normal 1.75 m person: x350 in ant units
const LEN = 0.29, LIFT_H = 0.3;
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3();

/** world position of a point in shoe space (metres) for a foot state (same transforms as <GiantShoe>) */
function shoePoint(st: FootState, local: V3): THREE.Vector3 {
  const pitch = (st.pitch * Math.PI) / 180;
  const p = new THREE.Vector3(local[0], local[1], local[2] + LEN * 0.32);
  p.applyAxisAngle(new THREE.Vector3(1, 0, 0), -pitch);
  p.add(new THREE.Vector3(0, st.lift * LIFT_H, -LEN * 0.32));
  p.multiplyScalar(S).applyAxisAngle(new THREE.Vector3(0, 1, 0), GIANT_ROT);
  return p.add(new THREE.Vector3(...st.pos));
}

/** a tapered open tube of unit length along +y, radius 1 at the bottom -> k at the top, with cloth folds near the
 *  bottom (bunched trouser hem) when `hem` */
const tubeGeo = (k: number, hem: boolean) => {
  const g = new THREE.CylinderGeometry(k, 1, 1, 40, hem ? 24 : 6, false);
  g.translate(0, 0.5, 0);
  if (hem) {
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), b = Math.max(0, 1 - y / 0.35);
      const r = Math.hypot(x, z) * (1 + b * (0.07 * Math.sin(a * 5 + y * 40) + 0.05 * Math.sin(a * 9 - y * 70)) + 0.02 * Math.sin(a * 3 + y * 9));
      p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
    }
    g.computeVertexNormals();
  }
  return g;
};

type Mats = { denim: THREE.MeshStandardMaterial; jacket: THREE.MeshStandardMaterial; skin: THREE.MeshStandardMaterial; hair: THREE.MeshStandardMaterial };
/** the giant's body fades into the overcast sky with height (the leg "disappears into the sky"): above `uFade` the
 *  colour is replaced by the street HDRI the background shows in that direction (same lookup as the ground's HDRI
 *  projection, world/macro.ts), so the fade matches the sky exactly whatever its gradient */
export const SKY_FADE = {
  tHdri: { value: null as THREE.Texture | null }, uHdriRot: { value: (STREET_HDRI_ROT * Math.PI) / 180 }, uHdriI: { value: 1 },
  uFade: { value: new THREE.Vector2(210, 580) }, uGround: { value: 0 },
};
const skyFade = <M extends THREE.Material>(m: M, key: string): M => {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, SKY_FADE);
    sh.vertexShader = "varying vec3 vWiW;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n  vWiW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = "uniform sampler2D tHdri; uniform float uHdriRot, uHdriI, uGround; uniform vec2 uFade; varying vec3 vWiW;\n" +
      sh.fragmentShader.replace("#include <fog_fragment>", `#include <fog_fragment>
        float wiH = smoothstep(uFade.x, uFade.y, vWiW.y - uGround);
        if (wiH > 0.0) {
          vec3 d = normalize(vWiW - cameraPosition);
          float cr = cos(uHdriRot), sr = sin(uHdriRot);
          d = vec3(cr * d.x + sr * d.z, d.y, -sr * d.x + cr * d.z);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, texture(tHdri, equirectUv(d)).rgb * uHdriI, wiH);
        }`);
  };
  m.customProgramCacheKey = () => `wi-skyfade-${key}`;
  return m;
};
const mk = (): Mats => {
  const denim = canvasTex("giant:denim", 512, (g, n) => {
    g.fillStyle = "#33508a"; g.fillRect(0, 0, n, n);
    const r = rand(5);
    g.lineWidth = n / 90;
    for (let i = -n; i < 2 * n; i += n / 36) { g.strokeStyle = `rgba(${150 + r() * 60},${170 + r() * 50},${210 + r() * 40},0.26)`; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + n, n); g.stroke(); }
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(230,235,245,${r() * 0.12})`; g.fillRect(r() * n, r() * n, 4 + r() * 8, 1.5); }
  }, true, [8, 10]);
  return {
    denim: skyFade(new THREE.MeshStandardMaterial({ color: "#b8c0d4", map: denim, roughness: 0.95, bumpMap: denim, bumpScale: 2 }), "denim"),
    jacket: skyFade(new THREE.MeshStandardMaterial({ color: untone("#9a4a36"), roughness: 0.9 }), "jacket"),
    skin: skyFade(new THREE.MeshStandardMaterial({ color: untone("#c9906c"), roughness: 0.7 }), "skin"),
    hair: skyFade(new THREE.MeshStandardMaterial({ color: untone("#3a2a20"), roughness: 0.85 }), "hair"),
  };
};
const seg = (A: THREE.Vector3, B: THREE.Vector3, r: number, out: THREE.Matrix4) => {
  _v.subVectors(B, A);
  const len = Math.max(1e-4, _v.length());
  _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), _v.multiplyScalar(1 / len));
  return out.compose(A, _q, new THREE.Vector3(r, len, r));
};
/** knee of a two-bone leg, bent toward `fwd` */
function kneeOf(hip: THREE.Vector3, ankle: THREE.Vector3, L1: number, L2: number, fwd: THREE.Vector3) {
  const d = new THREE.Vector3().subVectors(ankle, hip), dist = THREE.MathUtils.clamp(d.length(), Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3);
  const dir = d.normalize(), a = (L1 * L1 + dist * dist - L2 * L2) / (2 * dist), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  const perp = fwd.clone().addScaledVector(dir, -fwd.dot(dir));
  if (perp.lengthSq() < 1e-8) perp.set(0, 0, 1);
  return hip.clone().addScaledVector(dir, a).addScaledVector(perp.normalize(), h);
}

/** the passer-by: sneakers + legs + body, at frame f */
export const NearGiant: React.FC<{ f: number }> = ({ f }) => {
  const M = useMemo(mk, []);
  const geos = useMemo(() => ({ shin: tubeGeo(1.08, true), thigh: tubeGeo(1.12, false), arm: tubeGeo(0.8, false), ball: new THREE.SphereGeometry(1, 32, 20), cap: new THREE.CapsuleGeometry(1, 1, 8, 24) }), []);
  const nodes = useMemo(() => {
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; o.matrixAutoUpdate = false; o.frustumCulled = false; o.layers.set(NOINK); return o; };
    return {
      shinN: mesh(geos.shin, M.denim), shinF: mesh(geos.shin, M.denim), thighN: mesh(geos.thigh, M.denim), thighF: mesh(geos.thigh, M.denim),
      hips: mesh(geos.ball, M.denim), torso: mesh(geos.cap, M.jacket), armN: mesh(geos.arm, M.jacket), armF: mesh(geos.arm, M.jacket),
      head: mesh(geos.ball, M.skin), hair: mesh(geos.ball, M.hair),
    };
  }, [geos, M]);
  const hdr = useAsset<THREE.Texture>(`hdr:${STREET_HDRI}`, () => loadHDR(STREET_HDRI));
  const near = footAt(FEET.near, f), far = footAt(FEET.far, f);
  if (!near.visible && !far.visible) return null;
  SKY_FADE.tHdri.value = hdr; SKY_FADE.uHdriI.value = MOODS.street.bgI;
  // ankles (inside the heel collar), hips over the feet, knees bent forward
  const ankN = shoePoint(near, [0, 0.1, -0.075]), ankF = shoePoint(far, [0, 0.1, -0.075]);
  const fwd = new THREE.Vector3(...GDIR), side = new THREE.Vector3(fwd.z, 0, -fwd.x);          // giant's left (toward the camera)
  const mid = ankN.clone().add(ankF).multiplyScalar(0.5);
  const ground = Math.min(near.pos[1], far.pos[1]);
  SKY_FADE.uGround.value = ground;
  const pelvis = new THREE.Vector3(mid.x, ground + 0.93 * S - Math.abs(ankN.clone().sub(ankF).dot(fwd)) * 0.05, mid.z).addScaledVector(fwd, 0.02 * S);
  const sideN = ankN.clone().sub(ankF).dot(side) >= 0 ? 1 : -1;
  const hipN = pelvis.clone().addScaledVector(side, 0.095 * S * sideN), hipF = pelvis.clone().addScaledVector(side, -0.095 * S * sideN);
  const L1 = 0.42 * S, L2 = 0.415 * S;     // nearly straight when standing
  const kN = kneeOf(hipN, ankN, L1, L2, fwd), kF = kneeOf(hipF, ankF, L1, L2, fwd);
  const n = nodes;
  seg(ankN, kN, 0.064 * S, n.shinN.matrix); seg(ankF, kF, 0.064 * S, n.shinF.matrix);
  seg(kN, hipN, 0.07 * S, n.thighN.matrix); seg(kF, hipF, 0.07 * S, n.thighF.matrix);
  const yaw = GIANT_ROT;
  n.hips.matrix.compose(pelvis.clone().add(new THREE.Vector3(0, 0.03 * S, 0)), _q.setFromEuler(_e.set(0, yaw, 0)), new THREE.Vector3(0.2 * S, 0.13 * S, 0.13 * S));
  // torso: a capsule leaning a little forward, swaying with the stride
  const sway = ankN.clone().sub(ankF).dot(fwd) / (1.4 * S);
  const chest = pelvis.clone().add(new THREE.Vector3(0, 0.34 * S, 0)).addScaledVector(fwd, 0.03 * S);
  n.torso.matrix.compose(chest, _q.setFromEuler(_e.set(0.06, yaw, 0.03 * sway, "YXZ")), new THREE.Vector3(0.18 * S, 0.2 * S, 0.12 * S));
  // arms: hands in the jacket pockets (short, close to the body: nothing dangles in front of the leg when seen from below)
  for (const [arm, s] of [[n.armN, 1], [n.armF, -1]] as const) {
    const sh = chest.clone().add(new THREE.Vector3(0, 0.16 * S, 0)).addScaledVector(side, 0.19 * S * s * sideN);
    const hd = chest.clone().add(new THREE.Vector3(0, -0.2 * S, 0)).addScaledVector(side, 0.15 * S * s * sideN).addScaledVector(fwd, 0.04 * S);
    seg(sh, hd, 0.05 * S, arm.matrix);
  }
  const head = chest.clone().add(new THREE.Vector3(0, 0.42 * S, 0));
  n.head.matrix.compose(head, _q.setFromEuler(_e.set(0, yaw, 0)), new THREE.Vector3(0.09 * S, 0.115 * S, 0.1 * S));
  n.hair.matrix.compose(head.clone().add(new THREE.Vector3(0, 0.03 * S, 0)).addScaledVector(fwd, -0.01 * S), _q.setFromEuler(_e.set(0, yaw, 0)), new THREE.Vector3(0.095 * S, 0.105 * S, 0.105 * S));
  for (const o of Object.values(n)) o.matrixWorldNeedsUpdate = true;
  const rot = (GIANT_ROT * 180) / Math.PI;
  return (
    <>
      {near.visible ? <GiantShoe position={near.pos} rotationY={rot} lift={near.lift} pitch={near.pitch} leg={false} /> : null}
      {far.visible ? <GiantShoe position={far.pos} rotationY={rot} lift={far.lift} pitch={far.pitch} leg={false} /> : null}
      {hdr ? Object.entries(n).map(([k, o]) => <primitive key={k} object={o} dispose={null} />) : null}
    </>
  );
};

// ---------------------------------------------------------------- stomp dust
const DUST_N = 36;
const dustMat = () => {
  const cv = document.createElement("canvas"); cv.width = cv.height = 128;
  const g = cv.getContext("2d")!, r = rand(17);
  for (let i = 0; i < 26; i++) {
    const x = 64 + (r() - 0.5) * 60, y = 64 + (r() - 0.5) * 50, rad = 18 + r() * 30;
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, "rgba(255,255,255,0.32)"); gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(cv);
  const m = new THREE.MeshBasicMaterial({ map: tex, color: untone("#bdb6aa"), transparent: true, depthWrite: false, opacity: 1, fog: true });
  // the instance colour's red channel is the puff's opacity (not a tint)
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
#ifdef USE_INSTANCING_COLOR
  diffuseColor.rgb /= max(vColor.r, 1e-3); diffuseColor.a *= vColor.r;
#endif`);
  };
  m.customProgramCacheKey = () => "wi-stomp-dust";
  return m;
};
/** concrete dust kicked out from under each landing sole: puffs rolling outward and up, fading over ~1.5 s */
export const StompDust: React.FC<{ f: number }> = ({ f }) => {
  const { camera } = useThree();
  const o = useMemo(() => {
    const mat = dustMat();
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, DUST_N * STOMPS.length);
    im.frustumCulled = false; im.layers.set(NOINK); im.renderOrder = 5;
    const col = new THREE.Color();
    for (let i = 0; i < im.count; i++) im.setColorAt(i, col.setScalar(1));
    return { im, mat };
  }, []);
  const steps = [FEET.far[0], FEET.near[0], FEET.far[1], FEET.near[1], FEET.far[2]];
  const r = rand(3);
  const col = new THREE.Color();
  let i = 0;
  STOMPS.forEach(([f0, power], si) => {
    const st = steps[si], c = new THREE.Vector3(...st.to);
    const fwd = new THREE.Vector3(...GDIR);
    for (let j = 0; j < DUST_N; j++, i++) {
      const a = r() * Math.PI * 2, sp = 0.6 + r() * 0.7, sz = 0.6 + r() * 0.8, life = 30 + r() * 25, dl = r() * 3;
      const t = f - f0 - dl, u = t / life;
      if (t < 0 || u >= 1) { o.im.setMatrixAt(i, _m.makeScale(0, 0, 0)); continue; }
      // start on the sole rim (an ellipse 0.15 x 0.06 m around the shoe), roll outward along the ground, rise slowly
      const rim = new THREE.Vector3(Math.cos(a) * 0.065, 0, Math.sin(a) * 0.16).multiplyScalar(S);
      rim.set(rim.x * Math.cos(GIANT_ROT) + rim.z * Math.sin(GIANT_ROT), 0, -rim.x * Math.sin(GIANT_ROT) + rim.z * Math.cos(GIANT_ROT));
      const out = rim.clone().normalize();
      const d = (1 - Math.exp(-t / 7)) * 40 * sp * power ** 0.5;
      const p = c.clone().add(rim).addScaledVector(out, d).add(new THREE.Vector3(0, 3 + 10 * (1 - Math.exp(-t / 14)) * sz + d * 0.15, 0)).addScaledVector(fwd, 2 * Math.sin(a));
      const s = (12 + 30 * (1 - Math.exp(-t / 10))) * sz * Math.min(1.4, 0.55 + power * 0.2);
      _q.copy(camera.quaternion);
      o.im.setMatrixAt(i, _m.compose(p, _q, new THREE.Vector3(s, s, s)));
      const fade = Math.min(1, t / 3) * (1 - u) ** 1.6 * Math.min(1, power / 2.5);
      o.im.setColorAt(i, col.setRGB(fade, fade, fade));
    }
  });
  o.im.instanceMatrix.needsUpdate = true;
  if (o.im.instanceColor) o.im.instanceColor.needsUpdate = true;
  return <primitive object={o.im} dispose={null} />;
};
