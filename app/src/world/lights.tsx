// <MacroLights>: key light (sun / moon; world-fixed direction; shadows that include the NOINK world layer), hemisphere
// fill, fog, and the background: the street HDRI (environment + optional background) or the procedural <MacroSky>
// dome (dusk, night, thermal). Everything is written DURING RENDER (render-safety rule, docs/BRIEF.md).
// Scale: give `scale` = the hero scale k (1 at ant scale, 350 at human size): fog distances and the shadow box grow with
// it, so one rig lights both the giant view and the macro view of the shrink.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { HDRI, loadHDR, useAsset, useSceneState } from "../engine/assets";
import { NOINK } from "../engine/ink";
import { untone } from "../engine/tone";
import { useStage } from "../engine/context";
import { MoodArg, Mood, moodOf } from "./moods";
import { NOISE_GLSL, V3 } from "./util";

/** v1 street photo (houses in it). v2 keeps it only for Ground's optional far projection; skies use the pure skies. */
export const STREET_HDRI = "world/hdri/urban_street_03_2k.hdr";
/** rotation (deg) that lines the HDRI street up with the yard (sidewalk along z) */
export const STREET_HDRI_ROT = 90;
/** v2: overcast pure sky (no houses: the street is real 3D now, street3d.tsx) and the sunset photo sky */
export const SKY_HDRI = "world/hdri/kloofendal_overcast_puresky_2k.hdr";
export const SUNSET_HDRI = "world/hdri/belfast_sunset_puresky_2k.hdr";
/** azimuth (atan2(z, x), rad) of the sun in SUNSET_HDRI as three samples it (measured: u 0.604, 2.1 deg up) */
const SUNSET_SUN = 0.653;

export type MacroLightsProps = {
  mood: MoodArg;
  target: V3;                 // centre of the shadow box (the hero)
  scale?: number;             // hero scale k (default 1): fog and shadow box scale with it
  shadowSize?: number;        // half-size of the shadow box at k = 1 (AU, default 26)
  shadowMap?: number;         // default 4096
  hdriRot?: number;           // degrees (default STREET_HDRI_ROT)
  keyScale?: number;
};

export const MacroLights: React.FC<MacroLightsProps> = ({ mood, target, scale = 1, shadowSize = 26, shadowMap = 4096, hdriRot = STREET_HDRI_ROT, keyScale = 1 }) => {
  const { scene } = useThree();
  const m = moodOf(mood);
  const key = useMemo(() => {
    const l = new THREE.DirectionalLight();
    l.name = "wi-key";
    l.shadow.mapSize.set(shadowMap, shadowMap);
    l.shadow.camera.layers.enable(NOINK);   // the whole world lives on NOINK
    return l;
  }, [shadowMap]);
  const hemi = useMemo(() => new THREE.HemisphereLight(), []);
  const S = shadowSize * Math.max(1, scale * 0.9), D = S * 2.2 + 40;
  key.color.set(m.sunCol);
  key.intensity = m.sunI * keyScale;
  key.castShadow = m.sunI * keyScale > 0.01;
  const texel = (2 * S) / shadowMap;
  const tx = Math.round(target[0] / texel) * texel, ty = Math.round(target[1] / texel) * texel, tz = Math.round(target[2] / texel) * texel;
  key.position.set(tx + m.sunDir[0] * D, ty + m.sunDir[1] * D, tz + m.sunDir[2] * D);
  key.target.position.set(tx, ty, tz);
  key.target.updateMatrixWorld();
  const sc = key.shadow.camera;
  if (sc.right !== S || sc.far !== 2 * D) { sc.left = -S; sc.right = S; sc.top = S; sc.bottom = -S; sc.near = D * 0.02; sc.far = 2 * D; sc.updateProjectionMatrix(); }
  key.shadow.bias = -0.0002;
  key.shadow.normalBias = texel * 1.5;
  hemi.color.set(m.hemiSky); hemi.groundColor.set(m.hemiGround); hemi.intensity = m.hemiI;

  // fog: ant-scale haze from the mood; at human size (k = 350) a light street haze (the far end of the street fades)
  const s = Math.log(Math.max(1, scale)) / Math.log(350);
  const fN = Math.exp(Math.log(m.fogNear) + (Math.log(9000) - Math.log(m.fogNear)) * s), fF = Math.exp(Math.log(m.fogFar) + (Math.log(90000) - Math.log(m.fogFar)) * s);
  const fk = `${m.fog}|${fN.toFixed(1)}|${fF.toFixed(0)}|${m.bg}|${m.haze}`;
  useSceneState(scene, fk, () => ({
    ...(m.bg === "sky" ? { background: untone(m.haze), environment: null } : {}),
    fog: new THREE.Fog(untone(m.fog), fN, fF),
  }));
  scene.backgroundIntensity = m.bg === "hdri" ? m.bgI : 1;
  return (
    <>
      <primitive object={key} dispose={null} />
      <primitive object={key.target} dispose={null} />
      <primitive object={hemi} dispose={null} />
      {m.bg === "hdri"
        ? <HDRI path={m.hdri ?? SKY_HDRI} background intensity={m.env} rotation={hdriRot} blur={m.bgBlur} />
        : <MacroSky mood={m} />}
    </>
  );
};

// ---------------------------------------------------------------- procedural sky (dusk, night, thermal)
const vec = (hex: string) => { const c = untone(hex); return new THREE.Vector3(c.r, c.g, c.b); };
const lin = (hex: string) => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); };
const skyMat = () => new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false,
  uniforms: {
    uZen: { value: new THREE.Vector3() }, uHor: { value: new THREE.Vector3() }, uHaze: { value: new THREE.Vector3() },
    uGlowCol: { value: new THREE.Vector3() }, uGlowI: { value: 0 }, uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uDisc: { value: 0 }, uStars: { value: 0 }, uTime: { value: 0 },
    tPhoto: { value: null as THREE.Texture | null }, uPhoto: { value: 0 }, uPhotoRot: { value: 0 }, uPhotoI: { value: 1 },
  },
  vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform vec3 uZen, uHor, uHaze, uGlowCol, uSunDir; uniform float uGlowI, uDisc, uStars, uTime; varying vec3 vDir;
    uniform sampler2D tPhoto; uniform float uPhoto, uPhotoRot, uPhotoI;
    vec2 eqUv(vec3 d) { return vec2(atan(d.z, d.x) * 0.1591549 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.3183099 + 0.5); }
    ${NOISE_GLSL}
    void main(){
      vec3 d = normalize(vDir);
      float h = d.y;
      vec3 c = mix(uHor, uZen, pow(smoothstep(-0.02, 0.75, h), 0.55));
      c = mix(c, uHaze, smoothstep(0.07, -0.01, h));
      // soft cloud streaks near the horizon (lit by the glow)
      float cl = wiFbm(vec2(atan(d.z, d.x) * 3.0, h * 22.0)) * smoothstep(0.32, 0.03, h) * smoothstep(-0.03, 0.04, h);
      float g = max(dot(d, uSunDir), 0.0);
      vec3 glow = uGlowCol * uGlowI * (pow(g, 5.0) * 0.4 + pow(g, 40.0) * 0.6);
      c += glow * (1.0 + 1.5 * max(cl, 0.0));
      c = mix(c, c * 0.82, max(-cl, 0.0) * 0.6);
      // sun / moon disc
      float disc = smoothstep(0.99985, 0.99993, dot(d, uSunDir));
      c += uGlowCol * uDisc * disc;
      // v2: a photographed sky (sunset), turned so its sun sits on uSunDir, faded in by uPhoto
      if (uPhoto > 0.0) {
        float cr = cos(uPhotoRot), sr = sin(uPhotoRot);
        vec3 q = vec3(cr * d.x - sr * d.z, max(d.y, 0.004), sr * d.x + cr * d.z);
        vec3 ph = texture2D(tPhoto, eqUv(q)).rgb * uPhotoI;
        ph = mix(ph, uHaze, smoothstep(0.03, -0.05, h));
        c = mix(c, ph + uGlowCol * uDisc * disc * 0.5, uPhoto);
      }
      // stars
      if (uStars > 0.0) {
        vec2 q = vec2(atan(d.z, d.x) * 180.0, asin(clamp(h, -1.0, 1.0)) * 180.0);
        vec2 cell = floor(q); vec2 f = fract(q) - 0.5;
        float r = wiHash(cell), b = wiHash(cell + 7.3);
        float s = step(0.985, r) * smoothstep(0.22, 0.0, length(f + (vec2(b, r) - 0.5) * 0.5));
        c += vec3(0.8, 0.88, 1.0) * s * (0.6 + 1.4 * b) * uStars * smoothstep(0.02, 0.2, h) * (0.8 + 0.2 * sin(uTime * 2.0 + b * 30.0));
      }
      gl_FragColor = vec4(c, 1.0);
    }`,
});
/** gradient dome around the camera (0.9 x camera.far): horizon glow, sun / moon disc, clouds, stars */
export const MacroSky: React.FC<{ mood: Mood }> = ({ mood: m }) => {
  const st = useStage();
  const { camera } = useThree();
  const mat = useMemo(skyMat, []);
  const pm = m.photo ?? 0, photo = useAsset<THREE.Texture>(`hdr:${SUNSET_HDRI}`, () => loadHDR(SUNSET_HDRI));   // always loaded: no frame without it when the mood blends in
  mat.uniforms.tPhoto.value = photo; mat.uniforms.uPhoto.value = photo ? pm : 0; mat.uniforms.uPhotoI.value = m.photoI ?? 1;
  mat.uniforms.uPhotoRot.value = SUNSET_SUN - Math.atan2(m.sunDir[2], m.sunDir[0]);
  const mesh = useMemo(() => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), mat);
    s.frustumCulled = false; s.renderOrder = -10; s.layers.set(NOINK);
    return s;
  }, [mat]);
  const u = mat.uniforms;
  (u.uZen.value as THREE.Vector3).copy(vec(m.zenith)); (u.uHor.value as THREE.Vector3).copy(vec(m.horizon)); (u.uHaze.value as THREE.Vector3).copy(vec(m.haze));
  (u.uGlowCol.value as THREE.Vector3).copy(lin(m.glow)); u.uGlowI.value = m.glowI; u.uDisc.value = m.disc; u.uStars.value = m.stars; u.uTime.value = st.f / 30;
  (u.uSunDir.value as THREE.Vector3).set(...m.sunDir);
  const R = (camera as THREE.PerspectiveCamera).far * 0.9;
  mesh.position.set(...st.cam.pos);
  mesh.scale.setScalar(R);
  return <primitive object={mesh} dispose={null} />;
};
