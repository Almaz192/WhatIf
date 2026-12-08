// Anti-flicker (2026-12-06; owner: background textures "swap colours" frame to frame, far black outlines shimmer).
// Three engine-level fixes, all automatic for every shot of every video:
//  1. SUPERSAMPLING: when rendering, the 3D canvas draws at SSAA x the output resolution and the browser box-filters it
//     down (ssaaFactor; Stage multiplies the canvas dpr by it). MSAA only smooths polygon edges; sub-pixel detail
//     inside surfaces (procedural windows / frames / curtains, specular glints on normal maps, halftone dots, thin
//     far poles, ink lines of tiny far objects) is point-sampled once per pixel and pops on / off as the camera moves.
//     Every pixel-sized value in the engine scales with the drawing-buffer height (ink widths, lens blur, bloom, VHS),
//     so the look is unchanged. inputProps `{ post: { ssaa: 1 } }` turns it off for quick drafts; Studio uses 1.
//  2. TEXTURE FILTERING: every mip-mapped texture of a rendered scene gets the GPU's maximum anisotropy (16): ground,
//     walls and roads seen at grazing angles stay sharp without crawling (GLB textures load with anisotropy 1).
//  3. LOGARITHMIC DEPTH (below).
//
// Logarithmic depth. The worlds span huge depth ranges (ant scale: near
// 0.01 m, far 120 km; city: 0.1 .. 4500 m). A standard 24-bit perspective depth buffer then has a depth step of
// d^2 / (near * 2^24): ~6 cm at 100 m and ~6 m at 1 km in the ant world, so any two surfaces closer than that swap
// order from frame to frame as the camera moves (z-fighting: textures "rapidly swapping colours" in the background),
// and the ink pass reads quantised depth there (shimmering far outlines). With log depth the step is ~1e-6 x the
// distance everywhere (0.1 mm at 100 m).
// Stage creates the renderer with `logarithmicDepthBuffer: true`. Every built-in three material and every shader that
// includes the `logdepthbuf_*` chunks follows automatically. A hand-written ShaderMaterial that does not would write
// plain perspective depth into a log-depth buffer (wrong occlusion), so `installAntiFlicker` wraps gl.render and patches
// such materials at compile time (onBeforeCompile; the material's own shader strings are never modified, so code that
// derives new shaders from them keeps working); the same goes for built-in materials whose onBeforeCompile swaps in a
// whole shader of its own. polygonOffset does not apply to a shader-written depth, so it is emulated in the depth write.
// Anything that READS a depth texture must decode log depth: distance = exp2(depth * log2(far + 1)) - 1 (LOGDEPTH_GLSL;
// ink.ts and lensblur.ts do; postprocessing's own DepthOfFieldEffect sets its LOG_DEPTH define by itself).
import * as THREE from "three";
import { getInputProps, getRemotionEnvironment } from "remotion";

/** GLSL: view distance (m, = -viewZ) from a log depth-buffer value; F = log2(far + 1) */
export const LOGDEPTH_GLSL = /* glsl */ `
float logDepthToDist(float depth, float F) { return exp2(depth * F) - 1.0; }`;

const VS_PARS = /* glsl */ `
#ifdef USE_LOGDEPTHBUF
varying float vFragDepth;
varying float vIsPerspective;
#endif
`;
const VS_TAIL = /* glsl */ `
#ifdef USE_LOGDEPTHBUF
  vFragDepth = 1.0 + gl_Position.w;
  vIsPerspective = projectionMatrix[2][3] == -1.0 ? 1.0 : 0.0;
#endif
`;
const FS_PARS = /* glsl */ `
#ifdef USE_LOGDEPTHBUF
uniform float logDepthBufFC;
varying float vFragDepth;
varying float vIsPerspective;
#endif
`;
/** fragment depth write; with polygonOffset the GL offset (factor * max depth slope + units * resolvable step) is
 *  applied here, because the hardware polygon offset does not touch a depth written by the shader (gl_FragDepth):
 *  without this, road markings, decals and stains would z-fight with the surface they lie on. */
const fragDepth = (po: [number, number] | null) => po ? /* glsl */ `
#if defined( USE_LOGDEPTHBUF )
  {
    float wiLD = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
    float wiM = max(abs(dFdx(wiLD)), abs(dFdy(wiLD)));
    gl_FragDepth = clamp(wiLD + ${po[0].toFixed(4)} * wiM + ${po[1].toFixed(4)} * 5.9604645e-8, 0.0, 1.0);
  }
#endif
` : /* glsl */ `
#if defined( USE_LOGDEPTHBUF )
  gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2(vFragDepth) * logDepthBufFC * 0.5;
#endif
`;

const MAIN = /\bvoid\s+main\s*\(\s*(?:void)?\s*\)/;
/** rename the shader's main() and call it from a new main() that adds `tail` (works with early returns) */
function wrapMain(src: string, pars: string, tail: string): string {
  const m = MAIN.exec(src);
  if (!m) return src;
  return `${src.slice(0, m.index)}${pars}void wiLogDepthMain()${src.slice(m.index + m[0].length)}\nvoid main() {\n  wiLogDepthMain();\n${tail}}\n`;
}

/** shader sources that write log depth: the chunks are added where missing; `po` = [factor, units] of polygonOffset */
export function addLogDepth(vs: string, fs: string, po: [number, number] | null = null): { vs: string; fs: string } {
  const hasFs = /logdepthbuf_fragment/.test(fs);
  return {
    vs: /logdepthbuf_vertex|vFragDepth/.test(vs) ? vs : wrapMain(vs, VS_PARS, VS_TAIL),
    fs: hasFs ? (po ? fs.replace("#include <logdepthbuf_fragment>", fragDepth(po)) : fs)
      : /gl_FragDepth/.test(fs) ? fs : wrapMain(fs, FS_PARS, fragDepth(po)),
  };
}

const done = new WeakSet<THREE.Material>();
const BASE_OBC = THREE.Material.prototype.onBeforeCompile;
const BASE_KEY = THREE.Material.prototype.customProgramCacheKey;

/** make a material write correct log depth (idempotent). Hand-written shaders get the chunks (a ShaderMaterial, or a
 *  built-in material whose onBeforeCompile swaps in its own shader, like the invisible hero's glass), and any material
 *  with polygonOffset gets the offset emulated in its depth write. The check runs on the FINAL source in onBeforeCompile;
 *  untouched built-in materials already have the chunks and are left alone. */
export function patchLogDepth(mat: THREE.Material) {
  if (done.has(mat)) return;
  done.add(mat);
  const s = mat as THREE.ShaderMaterial;
  if ((s as unknown as THREE.RawShaderMaterial).isRawShaderMaterial) return;
  if (!s.depthTest && !s.depthWrite) return;   // full-screen passes: depth is irrelevant
  const po: [number, number] | null = mat.polygonOffset && (mat.polygonOffsetFactor || mat.polygonOffsetUnits) ? [mat.polygonOffsetFactor, mat.polygonOffsetUnits] : null;
  const prev = s.onBeforeCompile, prevKey = s.customProgramCacheKey;
  const chunks = !s.isShaderMaterial || (/logdepthbuf_fragment/.test(s.fragmentShader) && /logdepthbuf_vertex/.test(s.vertexShader));
  if (chunks && prev === BASE_OBC && !po) return;   // plain built-in / chunk-complete shader: nothing to do
  const prevSrc = prev === BASE_OBC ? "" : prev.toString();
  s.onBeforeCompile = function (shader, renderer) {
    if (prev !== BASE_OBC) prev.call(this, shader, renderer);
    const r = addLogDepth(shader.vertexShader, shader.fragmentShader, po);
    shader.vertexShader = r.vs; shader.fragmentShader = r.fs;
  };
  const tag = `|wiLogDepth${po ? `:${po[0]},${po[1]}` : ""}`;
  s.customProgramCacheKey = prevKey === BASE_KEY
    ? () => `${prevSrc}${tag}`
    : function (this: THREE.Material) { return `${prevKey.call(this)}${tag}`; };
  s.needsUpdate = true;
}

// ---------------------------------------------------------------- texture filtering
const MAP_KEYS = ["map", "normalMap", "roughnessMap", "metalnessMap", "aoMap", "emissiveMap", "bumpMap", "alphaMap",
  "displacementMap", "specularMap", "clearcoatMap", "clearcoatNormalMap", "clearcoatRoughnessMap", "sheenColorMap",
  "transmissionMap", "specularColorMap", "specularIntensityMap", "anisotropyMap", "iridescenceMap", "lightMap"] as const;
const texSeen = new WeakSet<THREE.Texture>();
let maxAniso = 16;
const MIPS = new Set<THREE.TextureFilter>([THREE.LinearMipmapLinearFilter, THREE.LinearMipmapNearestFilter, THREE.NearestMipmapLinearFilter, THREE.NearestMipmapNearestFilter]);
function sharpen(t: unknown) {
  const tex = t as THREE.Texture | null;
  if (!tex || !tex.isTexture || texSeen.has(tex)) return;
  texSeen.add(tex);
  if ((tex as THREE.DataTexture).isDataTexture || !MIPS.has(tex.minFilter) || tex.magFilter === THREE.NearestFilter) return;
  if (!tex.generateMipmaps && !tex.mipmaps?.length) return;
  if (tex.anisotropy >= maxAniso) return;
  tex.anisotropy = maxAniso;
  if (tex.version > 0) tex.needsUpdate = true;   // already uploaded: the sampler state is set on (re)upload
}
const texDone = new WeakSet<THREE.Material>();
function sharpenMaterial(m: THREE.Material) {
  if (texDone.has(m)) return;
  texDone.add(m);
  const r = m as unknown as Record<string, unknown>;
  for (const k of MAP_KEYS) sharpen(r[k]);
  const u = (m as THREE.ShaderMaterial).uniforms;
  if (u) for (const k in u) sharpen(u[k]?.value);
}

// ---------------------------------------------------------------- the render hook
const visitAll = (o: THREE.Object3D) => {
  const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
  if (!m) return;
  for (const x of Array.isArray(m) ? m : [m]) { if (!x) continue; patchLogDepth(x); sharpenMaterial(x); }
  const c = o as THREE.Mesh;   // shadow-map materials (perspective spot-light shadow cameras use log depth too)
  if (c.customDepthMaterial) patchLogDepth(c.customDepthMaterial);
  if (c.customDistanceMaterial) patchLogDepth(c.customDistanceMaterial);
};
const visitTex = (o: THREE.Object3D) => {
  const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
  if (!m) return;
  for (const x of Array.isArray(m) ? m : [m]) if (x) sharpenMaterial(x);
};

const installed = new WeakSet<THREE.WebGLRenderer>();
/** wrap gl.render once per renderer: before a scene is drawn, its hand-written ShaderMaterials get log depth (when the
 *  renderer uses it) and its mip-mapped textures the maximum anisotropy. Cheap: one traversal, work once per material. */
export function installAntiFlicker(gl: THREE.WebGLRenderer) {
  if (installed.has(gl)) return;
  installed.add(gl);
  maxAniso = Math.min(16, gl.capabilities.getMaxAnisotropy() || 1);
  const log = gl.capabilities.logarithmicDepthBuffer;
  const render = gl.render.bind(gl);
  gl.render = (scene: THREE.Object3D, camera: THREE.Camera) => {
    scene.traverse(log ? visitAll : visitTex);
    const ov = (scene as THREE.Scene).overrideMaterial;
    if (ov && log) patchLogDepth(ov);
    render(scene, camera);
  };
}

// ---------------------------------------------------------------- supersampling
/** default supersampling factor while rendering (per axis: 2 = 4 shaded samples per output pixel) */
export const SSAA = 2;
/** supersampling factor for this page: inputProps `{ post: { ssaa: n } }` wins; Studio / Player previews use 1 */
export function ssaaFactor(): number {
  const o = (getInputProps() as { post?: { ssaa?: number } }).post?.ssaa;
  if (typeof o === "number" && o > 0) return o;
  return getRemotionEnvironment().isRendering ? SSAA : 1;
}
