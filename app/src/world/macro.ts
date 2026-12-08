// Multi-scale world materials (the trick that lets one ground read at human height AND at ant height): every surface
// samples real CC0 photo textures in WORLD space at 2-3 scales at once (sidewalk slab 420 AU, 10 cm, 1 cm), each
// finer layer modulating the coarser one around its own mean colour. Mipmapping fades the fine layers out by itself
// when they get smaller than a pixel (giant view), and they take over when the camera is 2 AU above the ground (grains
// like boulders). Steep faces (crack walls, curb, pit wall) use triplanar projection. Surface types (concrete,
// asphalt, dirt, sand, soil) come from the yard map analytically (scale.ts constants), so their borders stay crisp at
// any distance; far-away cracks and joints are drawn as lines (yard map + procedural joints) where the mesh is coarse.
// Materials are MeshStandardMaterial + onBeforeCompile (shadows, fog, lights stay three's), all with the thermal patch.
import * as THREE from "three";
import { CRATER, STONE, YARD } from "./scale";
import { MAP_RECT } from "./terrain";
import type { TexSet } from "./textures";
import { worldPatch } from "./thermal";
import { NOISE_GLSL, WIND } from "./util";

const f = (x: number) => x.toFixed(4);

/** triplanar helpers shared by every world material (p = world position, w = blend weights, n = geometric normal) */
export const TRI_GLSL = /* glsl */ `
vec3 triW(vec3 n, float sharp) { vec3 w = pow(abs(n), vec3(sharp)); return w / (w.x + w.y + w.z); }
vec3 triD(sampler2D t, vec3 p, vec3 w, float tile) {
  vec3 c = vec3(0.0);
  if (w.y > 0.02) c += texture(t, vec2(p.x, -p.z) / tile).rgb * w.y;
  if (w.x > 0.02) c += texture(t, vec2(p.z, p.y) / tile).rgb * w.x;
  if (w.z > 0.02) c += texture(t, vec2(p.x, p.y) / tile).rgb * w.z;
  return c;
}
vec3 triN(sampler2D t, vec3 p, vec3 w, float tile) {
  vec3 d = vec3(0.0);
  if (w.y > 0.02) { vec2 a = texture(t, vec2(p.x, -p.z) / tile).xy * 2.0 - 1.0; d += vec3(a.x, 0.0, -a.y) * w.y; }
  if (w.x > 0.02) { vec2 a = texture(t, vec2(p.z, p.y) / tile).xy * 2.0 - 1.0; d += vec3(0.0, a.y, a.x) * w.x; }
  if (w.z > 0.02) { vec2 a = texture(t, vec2(p.x, p.y) / tile).xy * 2.0 - 1.0; d += vec3(a.x, a.y, 0.0) * w.z; }
  return d;
}
vec3 avgOf(sampler2D t) { return textureLod(t, vec2(0.5), 12.0).rgb; }
vec3 detail(vec3 c, vec3 avg, float k) { return mix(vec3(1.0), c / max(avg, vec3(0.03)), k); }
/** luminance-only detail with compressed highlights (no white blotches: real surfaces darken in pores and grime) */
float ldetail(vec3 c, vec3 avg, float k, float hi) { return mix(1.0, clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)) / max(dot(avg, vec3(0.2126, 0.7152, 0.0722)), 0.03), 0.45, hi), k); }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
`;

export type GroundKind = "street" | "dirt" | "lawn";
/** textures each ground kind samples (WebGL2 has 16 texture units: <= 13 here + shadow map + env + yard map) */
export const GROUND_TEX: Record<GroundKind, string[]> = {
  street: ["concrete.diff", "granular.diff", "granular.nor", "pebbles.diff", "pebbles.nor", "asphalt.diff", "asphalt.nor", "dirt.diff", "dirt.nor", "soil.diff"],
  dirt: ["concrete.diff", "granular.diff", "granular.nor", "dirt.diff", "dirt.nor", "trail.diff", "trail.nor", "river.diff", "river.nor", "sand.diff", "sand.nor", "soil.diff"],
  lawn: ["dirt.diff", "dirt.nor", "soil.diff", "soil.nor", "leaves.diff", "leaves.nor", "trail.diff", "trail.nor", "river.diff", "river.nor"],
};
const sname = (k: string) => `t_${k.replace(".", "_")}`;

/** the yard ground material for one zone kind */
/** shared per-material uniforms written during render: the HDRI ground projection (far ground fades into the photo's
 *  own street below the horizon, so the flat yard meets the HDRI houses without a seam at human height) */
export type GroundUniforms = { uHdriI: THREE.IUniform<number>; uHdriRot: THREE.IUniform<number>; uHdriFar: THREE.IUniform<THREE.Vector2> };
export function groundMaterial(kind: GroundKind, tex: TexSet, map: THREE.Texture, hdri: THREE.Texture | null) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0 });
  const U: GroundUniforms = { uHdriI: { value: 0 }, uHdriRot: { value: 0 }, uHdriFar: { value: new THREE.Vector2(3500, 10000) } };
  m.userData.wi = U;
  const names = GROUND_TEX[kind];
  const has = (k: string) => names.includes(k);
  const Y = YARD;
  m.onBeforeCompile = (sh) => {
    for (const k of names) sh.uniforms[sname(k)] = { value: tex[k] };
    sh.uniforms.tMap = { value: map };
    sh.uniforms.uMapRect = { value: new THREE.Vector3(MAP_RECT.x0, MAP_RECT.z0, MAP_RECT.size) };
    sh.uniforms.tHdri = { value: hdri };
    sh.uniforms.uWet = WIND.uWet;
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float aAO;\nvarying vec3 vWP; varying vec3 vWN; varying float vAO;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal); vAO = aAO;");
    const decl = names.map((k) => `uniform sampler2D ${sname(k)};`).join("\n");
    const D = (k: string) => sname(k);
    // ---- surfaces
    const concrete = has("concrete.diff") ? `
      {
        float ks = floor((p.z - ${f(Y.joint0)}) / ${f(Y.slabLen)});
        vec2 off = vec2(wiHash(vec2(ks, 1.3)), wiHash(vec2(ks, 7.9)));
        // each layer's contrast drops when it is magnified (texels >> pixels): no blurry blotches up close
        vec3 big = texture(${D("concrete.diff")}, vec2(p.x, -p.z) / 420.0 + off).rgb;
        vec3 c = vec3(0.18, 0.165, 0.142) * ldetail(big, avgOf(${D("concrete.diff")}), 0.8 * mw(420.0 / 2048.0), 1.12);
        vec3 mid = triD(${D("granular.diff")}, p, w, 26.0);
        c *= ldetail(mid, avgOf(${D("granular.diff")}), 0.45 * mw(26.0 / 1024.0), 1.1);
        vec3 dn = triN(${D("granular.nor")}, p, w, 26.0) * 0.45 * mw(26.0 / 1024.0);
        ${has("pebbles.diff") ? `
        vec3 mac = triD(${D("pebbles.diff")}, p, w, 2.6);
        c *= ldetail(mac, avgOf(${D("pebbles.diff")}), 0.8, 1.15) * mix(vec3(1.0), mac / max(avgOf(${D("pebbles.diff")}), vec3(0.03)) / max(lum(mac) / max(lum(avgOf(${D("pebbles.diff")})), 0.03), 0.03), 0.35);
        dn += triN(${D("pebbles.nor")}, p, w, 2.6) * 0.75;
        dn += triN(${D("granular.nor")}, p, w, 0.9) * 0.35;` : `
        vec3 mac = triD(${D("river.diff")}, p, w, 2.2);
        vec3 macD = detail(mac, avgOf(${D("river.diff")}), 0.6);
        c *= mix(vec3(lum(macD)), macD, 0.3);
        dn += triN(${D("river.nor")}, p, w, 2.2) * 0.75;`}
        c *= 0.93 + 0.14 * wiHash(vec2(ks, 3.1));
        float curb = 1.0 - smoothstep(${f(Y.curbX + Y.curbW - 1.5)}, ${f(Y.curbX + Y.curbW + 1.5)}, p.x);
        c *= mix(1.0, 1.08, curb);
        // tooled joints seen from afar (the near ones are real grooves in the mesh)
        float jd = abs(mod(p.z - ${f(Y.joint0)} + ${f(Y.slabLen * 0.5)}, ${f(Y.slabLen)}) - ${f(Y.slabLen * 0.5)});
        float jx = abs(p.x - ${f(Y.curbX + Y.curbW)});
        float jl = 1.0 - smoothstep(${f(Y.jointW * 0.5)} - fp, ${f(Y.jointW * 0.5)} + fp, min(jd, jx));
        c *= 1.0 - 0.5 * jl * farW;
        COL += c * wC; DN += dn * wC; RGH += 0.96 * wC;
      }` : "";
    const asphalt = has("asphalt.diff") ? `
      {
        vec3 c = vec3(0.075, 0.075, 0.078) * detail(triD(${D("asphalt.diff")}, p, w, 380.0), avgOf(${D("asphalt.diff")}), 0.7 * mw(380.0 / 1024.0));
        vec3 mac = triD(${D("pebbles.diff")}, p, w, 3.2);
        c *= detail(mac, avgOf(${D("pebbles.diff")}), 0.9);
        vec3 dn = triN(${D("asphalt.nor")}, p, w, 380.0) * 0.3 * mw(380.0 / 1024.0) + triN(${D("pebbles.nor")}, p, w, 3.2) * 1.0;
        // dashed centre line (worn white paint)
        float lineX = abs(p.x - ${f((Y.curbX + Y.farCurbX) / 2)});
        float dash = step(mod(p.z, 3150.0), 1400.0);
        float paint = (1.0 - smoothstep(17.0 - fp, 17.0 + fp, lineX)) * dash * (0.75 + 0.25 * wiNoise(p.xz * 0.4));
        c = mix(c, vec3(0.42, 0.42, 0.4), paint);
        COL += c * wA; DN += dn * wA * (1.0 - paint * 0.7); RGH += mix(0.82, 0.6, paint) * wA;
      }` : "";
    const dirt = `
      {
        vec3 dd = triD(${D("dirt.diff")}, p, w, 70.0);
        vec3 c = vec3(0.2, 0.165, 0.13) * detail(mix(vec3(lum(dd)), dd, 0.5), avgOf(${D("dirt.diff")}), 0.9 * mw(70.0 / 1024.0));
        vec3 dn = triN(${D("dirt.nor")}, p, w, 70.0) * 0.5 * mw(70.0 / 1024.0);
        ${has("trail.diff") ? `
        c *= detail(triD(${D("trail.diff")}, p, w, 9.0), avgOf(${D("trail.diff")}), 0.75 * mw(9.0 / 1024.0));
        dn += triN(${D("trail.nor")}, p, w, 9.0) * 0.6 * mw(9.0 / 1024.0);` : ""}
        ${has("river.diff") ? `
        c *= detail(triD(${D("river.diff")}, p, w, 1.5), avgOf(${D("river.diff")}), 0.55);
        dn += triN(${D("river.nor")}, p, w, 1.5) * 0.8;` : `
        c *= detail(triD(${D("pebbles.diff")}, p, w, 2.0), avgOf(${D("pebbles.diff")}), 0.45);
        dn += triN(${D("pebbles.nor")}, p, w, 2.0) * 0.7;`}
        COL += c * wD; DN += dn * wD; RGH += 0.95 * wD;
      }`;
    const sand = has("sand.diff") ? `
      {
        vec3 c = vec3(0.46, 0.34, 0.19) * detail(triD(${D("sand.diff")}, p, w, 26.0), avgOf(${D("sand.diff")}), 0.8 * mw(26.0 / 1024.0));
        vec3 g = triD(${D("river.diff")}, p, w, 0.95);
        vec3 gd = detail(g, avgOf(${D("river.diff")}), 1.0);
        c *= mix(vec3(lum(gd)), gd, 0.35) * 1.05;
        vec3 dn = triN(${D("sand.nor")}, p, w, 26.0) * 0.35 * mw(26.0 / 1024.0) + triN(${D("river.nor")}, p, w, 0.95) * 1.0;
        COL += c * wS; DN += dn * wS; RGH += 0.78 * wS;
      }` : "";
    const soil = has("soil.nor") ? `
      {
        vec3 c = vec3(0.09, 0.07, 0.05) * detail(triD(${D("soil.diff")}, p, w, 50.0), avgOf(${D("soil.diff")}), 0.9 * mw(50.0 / 1024.0));
        vec3 dn = triN(${D("soil.nor")}, p, w, 50.0) * 0.5 * mw(50.0 / 1024.0);
        float lit = smoothstep(-0.1, 0.35, wiFbm(p.xz * 0.045 + 3.0));
        vec3 lv = triD(${D("leaves.diff")}, p, w, 16.0);
        c = mix(c, lv * 0.9, lit * 0.8 * mw(16.0 / 1024.0));
        dn += triN(${D("leaves.nor")}, p, w, 16.0) * 0.6 * lit * mw(16.0 / 1024.0);
        c *= detail(triD(${D("trail.diff")}, p, w, 3.0), avgOf(${D("trail.diff")}), 0.5);
        dn += triN(${D("trail.nor")}, p, w, 3.0) * 0.7;
        COL += c * wL; DN += dn * wL; RGH += 0.9 * wL;
      }` : `
      {
        vec3 c = triD(${D("soil.diff")}, p, w, 50.0);
        COL += c * wL; RGH += 0.9 * wL;
      }`;
    // a lawn seen from human height (the real blades are geometry in the grass zone)
    const lawnFar = `
      if (wL > 0.001) {
        float g1 = wiFbm(p.xz * 0.0035 + 4.0), g2 = wiNoise(p.xz * 0.06) * (1.0 - smoothstep(2.0, 9.0, fp));
        vec3 grass = mix(vec3(0.07, 0.11, 0.035), vec3(0.15, 0.2, 0.07), 0.5 + 0.5 * g1) * (0.85 + 0.25 * g2);
        grass = mix(grass, vec3(0.17, 0.16, 0.09), smoothstep(0.35, 0.7, wiFbm(p.xz * 0.0011 + 9.0)) * 0.5);
        float lf = smoothstep(0.35, 1.6, fp);
        COL = mix(COL, grass * wL + COL * (1.0 - wL), lf);
      }`;
    // ---- surface weights (analytic, crisp at any distance)
    const weights = `
      float n1 = wiFbm(p.xz * 0.011 + 1.7);
      float farSide = 1.0 - step(${f(Y.farCurbX + 3.6)}, p.x);                    // v2: far curb, sidewalk, gardens
      float farGarden = 1.0 - step(${f(Y.farWalkX)}, p.x);
      float wA = ${has("asphalt.diff") ? `(1.0 - step(${f(Y.curbX - 3.6)}, p.x)) * (1.0 - farSide)` : "0.0"};
      float wC = ${has("concrete.diff") ? `step(${f(Y.curbX - 3.6)}, p.x) * (1.0 - step(${f(Y.edgeX + 0.45)}, p.x)) + farSide * (1.0 - farGarden)` : "0.0"};
      float rest = max(0.0, 1.0 - wA - wC);
      float lawnE = ${f(Y.lawnX)} + 40.0 * wiFbm(vec2(p.z / 120.0, 1.7)) + 6.0 * n1;
      float wL = max(smoothstep(lawnE - 30.0, lawnE + 30.0, p.x), farGarden) * rest;
      float wS = 0.0;
      ${has("sand.diff") ? `
      float rc = length(p.xz - vec2(${f(CRATER.center[0])}, ${f(CRATER.center[2])}));
      float pit = 1.0 - smoothstep(${f(CRATER.R * 1.12)}, ${f(CRATER.R * 1.75)} + 3.0 * n1, rc);
      float drift = (1.0 - smoothstep(${f(Y.edgeX + 1.0)}, ${f(Y.edgeX + 14.0)} + 6.0 * n1, p.x)) * smoothstep(0.05, 0.4, wiFbm(vec2(p.z / 70.0, 3.3)));
      float patches = smoothstep(0.25, 0.55, wiFbm(p.xz * 0.03 + 9.0)) * 0.7;
      wS = clamp(max(max(pit, drift), patches), 0.0, 1.0) * (rest - wL);` : ""}
      float wD = max(0.0, rest - wL - wS);`;
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vWP; varying vec3 vWN; varying float vAO;
        uniform sampler2D tMap; uniform vec3 uMapRect;
        uniform sampler2D tHdri; uniform float uHdriI, uHdriRot; uniform vec2 uHdriFar; uniform float uWet;
        ${decl}
        ${NOISE_GLSL}
        ${TRI_GLSL}
        vec3 wiNrm; float wiRgh; float wiAO; float wiFp;
        float mw(float texel) { return 1.0 - 0.85 * smoothstep(2.5, 22.0, texel / wiFp); }`)
      .replace("#include <map_fragment>", `
        {
          vec3 p = vWP, N = normalize(vWN);
          vec3 w = triW(N, 6.0);
          float fp = length(fwidth(p.xz)) + 1e-4;              // pixel footprint (AU)
          wiFp = fp;
          float farW = smoothstep(0.25, 1.1, fp);
          ${weights}
          vec3 COL = vec3(0.0), DN = vec3(0.0); float RGH = 0.0;
          ${concrete}
          ${asphalt}
          if (wD > 0.001) ${dirt}
          ${sand ? `if (wS > 0.001) ${sand}` : ""}
          if (wL > 0.001) ${soil}
          ${lawnFar}
          // crack lines + grime from the yard map (far views; near cracks are real canyons in the mesh)
          vec4 mp = texture(tMap, (p.xz - uMapRect.xy) / uMapRect.z);
          COL *= 1.0 - 0.72 * mp.r * farW;
          COL *= mix(vec3(1.0), vec3(0.76, 0.72, 0.66), mp.g * 0.75);
          // cavity darkening (crack walls, joints, under the stone)
          COL *= mix(1.0, vAO, 0.45);
          // v2: rain wetness (darker, glossier)
          COL *= mix(1.0, 0.55, uWet);
          RGH = mix(RGH, 0.32, uWet);
          diffuseColor.rgb *= COL;
          wiNrm = normalize(N + DN * (1.0 - 0.6 * farW));
          wiRgh = RGH;
          wiAO = vAO;
        }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = wiRgh;")
      .replace("#include <normal_fragment_maps>", "normal = normalize((viewMatrix * vec4(wiNrm, 0.0)).xyz);")
      .replace("#include <aomap_fragment>", `reflectedLight.indirectDiffuse *= wiAO; reflectedLight.indirectSpecular *= wiAO * 0.35;
        reflectedLight.directDiffuse *= mix(1.0, wiAO, 0.5);`)
      .replace("#include <fog_fragment>", `#include <fog_fragment>
        if (uHdriI > 0.0) {
          vec3 vd = vWP - cameraPosition;
          float dist = length(vd);
          float fb = smoothstep(uHdriFar.x, uHdriFar.y, dist);
          if (fb > 0.0) {
            vec3 d = vd / dist;
            float cr = cos(uHdriRot), sr = sin(uHdriRot);
            d = vec3(cr * d.x + sr * d.z, d.y, -sr * d.x + cr * d.z);
            d.y = min(d.y, -0.002);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, texture(tHdri, equirectUv(d)).rgb * uHdriI, fb);
          }
        }`);
    worldPatch(sh);
  };
  m.customProgramCacheKey = () => `wi-ground-${kind}-${hdri ? 1 : 0}`;
  return m;
}

// ---------------------------------------------------------------- triplanar material for rocks, grains, the stone
export type TriOpts = {
  diff: THREE.Texture; nor?: THREE.Texture; tile: number; normalScale?: number;
  diff2?: THREE.Texture; nor2?: THREE.Texture; tile2?: number;     // optional second layer (e.g. moss on the stone)
  mix2?: string;            // GLSL float expression in (p, N) for the second layer's weight
  tint?: THREE.ColorRepresentation; rough?: number; metal?: number; sat?: number;
  local?: boolean;          // object-space projection (texture moves with the object: rolling grains)
  under?: number;           // albedo multiplier on downward faces (dark undersides), default 1
  heat?: number;            // thermal view: warmth of this material (thermal.tsx worldPatch)
  key: string;              // program cache key
  side?: THREE.Side;
};
/** world- (or object-) space triplanar textured standard material; instanceColor multiplies the albedo */
export function triMaterial(o: TriOpts) {
  const m = new THREE.MeshStandardMaterial({ color: o.tint ?? 0xffffff, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, side: o.side ?? THREE.FrontSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.tD = { value: o.diff };
    if (o.nor) sh.uniforms.tN = { value: o.nor };
    if (o.diff2) sh.uniforms.tD2 = { value: o.diff2 };
    if (o.nor2) sh.uniforms.tN2 = { value: o.nor2 };
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vTP; varying vec3 vTN; varying mat3 vTM;")
      .replace("#include <project_vertex>", `#include <project_vertex>
        #ifdef USE_INSTANCING
          ${o.local ? "vTP = position; vTN = normalize(objectNormal); vTM = normalMatrix * mat3(instanceMatrix);" : "vTP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz; vTN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal); vTM = mat3(viewMatrix);"}
        #else
          ${o.local ? "vTP = position; vTN = normalize(objectNormal); vTM = normalMatrix;" : "vTP = (modelMatrix * vec4(transformed, 1.0)).xyz; vTN = normalize(mat3(modelMatrix) * objectNormal); vTM = mat3(viewMatrix);"}
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vTP; varying vec3 vTN; varying mat3 vTM;
        uniform sampler2D tD; ${o.nor ? "uniform sampler2D tN;" : ""} ${o.diff2 ? "uniform sampler2D tD2;" : ""} ${o.nor2 ? "uniform sampler2D tN2;" : ""}
        ${NOISE_GLSL}
        ${TRI_GLSL}
        vec3 wiDN;`)
      .replace("#include <map_fragment>", `
        {
          vec3 p = vTP, N = normalize(vTN), w = triW(N, 4.0);
          vec3 c = triD(tD, p, w, ${f(o.tile)});
          ${o.sat !== undefined ? `c = mix(vec3(lum(c)), c, ${f(o.sat)});` : ""}
          wiDN = ${o.nor ? `triN(tN, p, w, ${f(o.tile)}) * ${f(o.normalScale ?? 1)}` : "vec3(0.0)"};
          ${o.diff2 ? `
          float m2 = clamp(${o.mix2 ?? "0.0"}, 0.0, 1.0);
          c = mix(c, triD(tD2, p, w, ${f(o.tile2 ?? o.tile)}), m2);
          ${o.nor2 ? `wiDN = mix(wiDN, triN(tN2, p, w, ${f(o.tile2 ?? o.tile)}), m2);` : ""}` : ""}
          ${o.under !== undefined ? `c *= mix(1.0, ${f(o.under)}, smoothstep(-0.15, -0.7, N.y));` : ""}
          diffuseColor.rgb *= c;
        }`)
      .replace("#include <normal_fragment_maps>", "normal = normalize(vTM * normalize(normalize(vTN) + wiDN)) * (gl_FrontFacing ? 1.0 : -1.0);");
    worldPatch(sh, o.heat ?? 0);
  };
  m.customProgramCacheKey = () => `wi-tri-${o.key}`;
  return m;
}

/** constants for other modules' GLSL */
export const STONE_GLSL_CONST = `const vec3 STONE_C = vec3(${f(STONE.center[0])}, ${f(STONE.center[1])}, ${f(STONE.center[2])});`;
