// What If 03 "Last Human": city materials (agent B). All are MeshStandardMaterial patched in onBeforeCompile, so the
// sun, its shadows, the hemisphere fill, the sky reflections (scene.environment) and the fog stay physically lit.
//  - facadeMaterial: procedural facades from the per-vertex data of cityGeo.tsx: brick / plaster / concrete panel /
//    glass curtain wall / stone; recessed windows (parallax: glass set back, reveals and sills), frames, curtains,
//    blinds; shop fronts with plain fascia bands (no text) and shutters; party walls, parapets, roofs. Windows are lit
//    per block from the block-light texture (R = windows, G = street lamps); his window has its own control.
//  - groundMaterial: asphalt with wear, patches, cracks, manholes, lane dashes, zebra crossings, stop lines; concrete
//    sidewalk slabs with a granite curb band; warm light pools under the street lamps (per block).
//  - lampMaterial / signalMaterial: instanced furniture, emissive lens per block level / amber blink.
// Uniform values are written during render by <City> (city.tsx); textures come from world/textures.ts.
import * as THREE from "three";
import { NOISE_GLSL } from "../util";
import { CITY, HOME_WINDOW } from "./cityLayout";
import type { TexSet } from "../textures";

export const CITY_TEX = ["brick.diff", "brick.nor", "concrete.diff", "granular.diff", "asphalt.diff", "asphalt.nor", "pebbles.diff"];

const BLOCK_GLSL = /* glsl */ `
uniform sampler2D uBlk;
vec4 blkAt(vec2 xz) { vec2 ij = floor(xz / ${CITY.P.toFixed(1)}) + ${(CITY.TEX / 2).toFixed(1)}; return texture2D(uBlk, (ij + 0.5) / ${CITY.TEX.toFixed(1)}); }
float ch1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float ch2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float ch3(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
vec3 sl(vec3 c) { return pow(c, vec3(2.2)); }
`;

/** the per-block light texture: R window lights, G street lamps (0..255) */
export function makeBlockTex() {
  const N = CITY.TEX, data = new Uint8Array(N * N * 4);
  const t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
  return t;
}

// ================================================================ facades
const FACADE_VERT_HEAD = /* glsl */ `
attribute float aU; attribute vec4 aB; attribute vec4 aG; attribute vec3 aW;
varying float vU; varying vec4 vB; varying vec4 vG; varying vec3 vW; varying vec3 vWP; varying vec3 vWN;`;
const FACADE_VERT_BODY = /* glsl */ `
vU = aU; vB = aB; vG = aG; vW = aW;
vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;
vWN = normalize(mat3(modelMatrix) * objectNormal);`;

const FACADE_FRAG_HEAD = /* glsl */ `
varying float vU; varying vec4 vB; varying vec4 vG; varying vec3 vW; varying vec3 vWP; varying vec3 vWN;
uniform sampler2D uBrickD, uBrickN, uConcD, uGranD;
uniform float uDay, uOcc, uLitK, uHome, uHomeCut, uDirt;
uniform vec3 uHomeC; uniform vec2 uHomeHS;
${NOISE_GLSL}
${BLOCK_GLSL}
vec3 plasterCol(float h) {
  vec3 c = h < 0.17 ? vec3(0.86, 0.79, 0.66) : h < 0.3 ? vec3(0.80, 0.65, 0.45) : h < 0.43 ? vec3(0.70, 0.69, 0.66)
    : h < 0.54 ? vec3(0.70, 0.48, 0.38) : h < 0.64 ? vec3(0.64, 0.68, 0.58) : h < 0.8 ? vec3(0.85, 0.83, 0.78)
    : h < 0.9 ? vec3(0.78, 0.63, 0.59) : vec3(0.60, 0.65, 0.70);
  return sl(c);
}
vec3 fabricCol(float h) {
  vec3 c = h < 0.3 ? vec3(0.90, 0.87, 0.80) : h < 0.5 ? vec3(0.82, 0.75, 0.64) : h < 0.62 ? vec3(0.62, 0.68, 0.74)
    : h < 0.74 ? vec3(0.66, 0.66, 0.64) : h < 0.86 ? vec3(0.68, 0.72, 0.60) : vec3(0.78, 0.62, 0.58);
  return sl(c);
}
vec3 frameCol(float h) { return h < 0.55 ? sl(vec3(0.9, 0.9, 0.88)) : h < 0.8 ? sl(vec3(0.2, 0.2, 0.21)) : sl(vec3(0.34, 0.24, 0.17)); }
vec3 fasciaCol(float h) {
  vec3 c = h < 0.2 ? vec3(0.13, 0.25, 0.2) : h < 0.38 ? vec3(0.14, 0.17, 0.27) : h < 0.52 ? vec3(0.38, 0.12, 0.12)
    : h < 0.66 ? vec3(0.12, 0.12, 0.12) : h < 0.8 ? vec3(0.55, 0.55, 0.53) : vec3(0.62, 0.5, 0.3);
  return sl(c);
}
vec3 litCol(float h) { return h < 0.66 ? vec3(1.0, 0.6, 0.3) : h < 0.9 ? vec3(1.0, 0.76, 0.5) : vec3(0.5, 0.66, 1.0); }

// the wall surface of a style at facade coords st = (u, y); nT = tangent-space normal
vec3 wallAlb(float style, float seed, vec2 st, out vec3 nT, out float rough) {
  nT = vec3(0.0, 0.0, 1.0); rough = 0.92;
  float big = wiFbm(st * vec2(0.07, 0.05) + seed * 17.0);
  vec3 c;
  if (style < 1.5) {
    vec2 bt = st / 1.4;
    c = texture2D(uBrickD, bt).rgb;
    nT = texture2D(uBrickN, bt).xyz * 2.0 - 1.0;
    if (style > 0.5) {
      float l = dot(c, vec3(0.3, 0.59, 0.11));
      vec3 tint = ch1(seed * 5.0) < 0.5 ? vec3(0.5, 0.36, 0.28) : vec3(0.95, 0.78, 0.5);
      c = mix(c, tint * l * 1.9, 0.8);
    } else c *= mix(vec3(1.0), vec3(1.1, 0.92, 0.85), ch1(seed * 7.0));
    c *= 0.86 + 0.26 * big;
  } else if (style < 2.5) {
    float t = dot(texture2D(uConcD, st / 3.2).rgb, vec3(0.333));
    c = plasterCol(seed) * (0.78 + 0.5 * t) * (0.9 + 0.16 * big);
    rough = 0.95;
  } else if (style < 3.5) {
    float t = dot(texture2D(uGranD, st / 2.2).rgb, vec3(0.333));
    c = sl(vec3(0.66, 0.66, 0.64)) * (0.65 + 0.7 * t) * (0.92 + 0.14 * big);
  } else if (style < 4.5) {
    c = sl(vec3(0.16, 0.2, 0.22)); rough = 0.25;
  } else {
    float t = dot(texture2D(uConcD, st / 2.6).rgb, vec3(0.333));
    c = sl(vec3(0.78, 0.72, 0.62)) * (0.8 + 0.4 * t) * (0.92 + 0.14 * big);
  }
  return c;
}

// one facade fragment -> albedo, roughness, metalness, emissive, ao, world normal
void cityFacade(vec3 P, vec3 N, vec3 V, out vec3 alb, out float rough, out float metal, out vec3 emis, out float ao, out vec3 nW, out float cut) {
  float seed = vB.x, style = vB.y, kind = vB.z, FW = vB.w;
  float gH = vG.x, fH = vG.y, rH = vG.z, cw = vG.w;
  float ww = vW.x, wh = vW.y, sill = vW.z;
  float u = vU, y = P.y;
  vec3 T = vec3(N.z, 0.0, -N.x);
  float vt = dot(V, T), vv = V.y, vn = max(dot(V, N), 0.08);
  vec4 BL = blkAt(P.xz - N.xz * 0.5);
  float lvl = BL.r;
  float fid = floor(N.x * 1.7 + N.z * 3.1 + 5.0);
  emis = vec3(0.0); metal = 0.0; ao = 1.0; cut = 0.0;
  vec3 nT;
  alb = wallAlb(style, seed, vec2(u, y), nT, rough);
  bool horiz = abs(N.y) > 0.5;
  vec3 wallC = alb;
  // grime: darker base, soft streaks
  float streak = wiNoise(vec2(u * 2.3 + seed * 40.0, y * 0.12)) * 0.5 + 0.5;
  if (!horiz) alb *= (1.0 - 0.22 * smoothstep(1.8, 0.0, y)) * (1.0 - uDirt * 0.16 * streak);
  // cornice at the roof line (walls and parapet faces): a pale stone band with a shadow line under it
  if (!horiz && (kind < 1.5 || (kind > 3.5 && kind < 4.5))) {
    float dc = y - rH;
    alb = mix(alb, sl(vec3(0.72, 0.7, 0.66)) * (0.88 + 0.18 * streak), 0.65 * step(-0.34, dc) * step(dc, 0.0));
    ao *= 1.0 - 0.5 * step(-0.44, dc) * step(dc, -0.34) - 0.25 * step(0.0, dc) * step(dc, 0.06);
  }

  if (kind > 2.5) {
    // roofs, parapets, roof boxes
    if (horiz && kind < 3.5) {   // roof membrane / gravel
      vec2 st = P.xz;
      float g = dot(texture2D(uGranD, st / 2.4).rgb, vec3(0.333));
      alb = sl(vec3(0.34, 0.33, 0.31)) * (0.6 + 0.8 * g) * (0.85 + 0.3 * wiFbm(st * 0.11 + seed * 9.0));
      rough = 0.95; nT = vec3(0.0, 0.0, 1.0);
    } else if (horiz) {          // parapet coping
      alb = sl(vec3(0.62, 0.6, 0.57)) * (0.85 + 0.3 * wiNoise(P.xz * 3.0)); rough = 0.8; nT = vec3(0.0, 0.0, 1.0);
    } else if (kind > 4.5) {     // roof boxes: stair housings (plaster) / plant rooms
      alb = mix(sl(vec3(0.62, 0.61, 0.58)), wallC, 0.35) * (0.9 + 0.15 * streak); nT = vec3(0.0, 0.0, 1.0);
    }
    // parapet faces keep the wall
  } else if (kind > 1.5) {
    // blank party wall: a slightly patched render
    alb = mix(alb, sl(vec3(0.6, 0.57, 0.52)) * (0.8 + 0.3 * streak), style < 1.5 ? 0.0 : 0.25);
  } else if (style > 3.5 && style < 4.5 && y > gH) {
    // ---------------- glass curtain wall
    float nC = floor(FW / cw), off = (FW - nC * cw) * 0.5;
    float cu = (u - off) / cw, ci = floor(cu);
    float fr = floor((y - gH) / fH), ly = y - gH - fr * fH;
    float lx = (fract(cu) - 0.5) * cw;
    float mull = step(cw * 0.5 - 0.05, abs(lx)) + step(abs(ly - fH * 0.24), 0.04) + step(fH - 0.06, ly);
    bool vision = ly > 0.95 && ly < fH - 0.06;
    float h = ch3(vec3(seed * 61.0 + fid, ci + 0.31 * floor(ci / 2.0), fr));
    vec3 tint = ch1(seed * 3.0) < 0.5 ? sl(vec3(0.3, 0.42, 0.45)) : sl(vec3(0.32, 0.36, 0.42));
    alb = vision ? tint * 0.18 : tint * 0.35;
    rough = 0.06; metal = vision ? 0.55 : 0.7;
    if (mull > 0.5) { alb = sl(vec3(0.5, 0.52, 0.54)); rough = 0.35; metal = 0.6; }
    else if (vision) {
      // offices left on: scattered single bays, warm to neutral, uneven brightness (no checkerboard)
      float lit = step(h, uOcc * 0.75) * step(ch3(vec3(seed * 13.0 + fid, ci, fr + 0.5)), lvl) * step(0.004, lvl);
      float hv = ch3(vec3(seed * 7.0 + fid, ci, fr + 2.3));
      vec3 lc = mix(vec3(1.0, 0.8, 0.56), vec3(0.98, 0.9, 0.78), hv);
      float panel = 0.7 + 0.3 * smoothstep(0.0, fH * 0.5, ly - 0.95);
      emis = lc * lit * uLitK * (0.35 + 0.5 * hv) * panel * (1.0 - 0.85 * uDay);
    }
    nT = vec3(0.0, 0.0, 1.0);
  } else if (y > gH + 0.02) {
    // ---------------- upper floors: punched windows
    float nC = max(0.0, floor((FW - 1.6) / cw)), off = (FW - nC * cw) * 0.5;
    float cu = (u - off) / cw, ci = floor(cu);
    float fr = floor((y - gH) / fH), fy0 = gH + fr * fH;
    bool ok = ci >= 0.0 && ci < nC && fy0 + fH <= rH + 0.05;
    vec2 hs = vec2(ww, wh) * 0.5;
    vec2 l = vec2((cu - ci - 0.5) * cw, y - fy0 - sill - hs.y);
    float wid = ch3(vec3(seed * 97.0 + fid, ci, fr));
    if (ok) {
      // sill and lintel on the facade plane
      bool sillZ = abs(l.x) < hs.x + 0.07 && l.y < -hs.y && l.y > -hs.y - 0.07;
      bool lint = abs(l.x) < hs.x + 0.12 && l.y > hs.y && l.y < hs.y + 0.2 && style < 1.5;
      if (sillZ) { alb = sl(vec3(0.66, 0.64, 0.6)); rough = 0.7; nT = vec3(0.0, 0.0, 1.0); }
      else if (lint) { alb = mix(alb, sl(vec3(0.6, 0.56, 0.5)), 0.6); }
      else if (l.y < -hs.y - 0.07 && l.y > -hs.y - 0.35 && abs(l.x) < hs.x + 0.07) ao = 0.8;
      if (abs(l.x) < hs.x && abs(l.y) < hs.y) {
        // his window?
        vec3 dh = P - uHomeC;
        bool home = N.x < -0.5 && abs(dh.x) < 0.3 && abs(dh.z) < uHomeHS.x + 0.02 && abs(dh.y) < uHomeHS.y + 0.02;
        if (home && uHomeCut > 0.5) { cut = 1.0; return; }
        float dep = 0.2;
        vec2 g = l - vec2(vt, vv) / vn * dep;
        nT = vec3(0.0, 0.0, 1.0);
        if (abs(g.x) > hs.x || abs(g.y) > hs.y) {
          // the reveal (jamb / soffit / inner sill)
          float k = g.y > hs.y ? 0.42 : g.y < -hs.y ? 0.95 : 0.7;
          alb = wallC * k; rough = 0.9; ao = 0.85;
        } else {
          float fw = 0.055;
          vec2 e = hs - abs(g);
          float two = step(1.15, ww);
          float trans = step(abs(g.y - (hs.y - 0.42)), 0.025) * step(0.5, ch1(seed * 11.0));
          bool frame = min(e.x, e.y) < fw || (two > 0.5 && abs(g.x) < 0.035) || trans > 0.5;
          if (frame) { alb = frameCol(ch1(seed * 23.0)); rough = 0.5; }
          else {
            // glass: dark room behind, curtains / blinds / net
            float ct = ch1(wid * 91.0), fh = ch1(wid * 57.0);
            vec3 fab = fabricCol(fh);
            float cover = 0.0, fold = 1.0;
            if (ct < 0.3) cover = 0.0;
            else if (ct < 0.6) {
              // side curtains with soft folds
              float edge = hs.x * (0.35 + 0.35 * fh);
              cover = smoothstep(edge - 0.02, edge + 0.02, abs(g.x));
              fold = 0.78 + 0.22 * sin(abs(g.x) * 6.2831 / 0.13 + fh * 9.0);
            } else if (ct < 0.8) {
              // a roller blind pulled part way down
              float bl = hs.y - (0.25 + 1.3 * fh) * hs.y;
              cover = smoothstep(bl - 0.015, bl + 0.015, g.y);
            } else cover = 0.5;    // net curtain
            fab *= fold;
            float room = 0.018 + 0.03 * smoothstep(-hs.y, hs.y, g.y) * ch1(wid * 7.0);
            alb = mix(vec3(room), fab * 0.55, cover);
            rough = 0.05; metal = 0.0;
            ao = 0.65 + 0.35 * smoothstep(0.0, 0.2, min(e.x, e.y));
            // lights
            float occ = uOcc * (0.55 + 0.9 * ch1(seed * 31.0));
            float lit = step(wid, occ) * step(ch1(wid * 43.0 + 0.3), lvl) * step(0.004, lvl);
            float k = home ? uHome : lit;
            if (k > 0.0) {
              vec3 lc = home ? vec3(1.0, 0.66, 0.34) : litCol(ch1(wid * 17.0));
              float cg = 0.65 + 0.55 * smoothstep(-hs.y, hs.y, g.y);
              vec3 glow = mix(lc * cg, lc * fab * 1.6, cover);
              emis = glow * k * uLitK * (home ? 2.6 : 1.0 + 0.6 * ch1(wid * 29.0)) * (1.0 - 0.85 * uDay);
            }
          }
        }
      }
    }
    // floor band (thin string course) on plaster / panel facades
    if (style > 1.5 && style < 3.5 && abs(y - gH) < 0.12) { alb = sl(vec3(0.7, 0.68, 0.64)) * 0.9; nT = vec3(0.0, 0.0, 1.0); }
    if (style > 2.5 && style < 3.5) {   // panel joints
      if (abs(fract((y - gH) / fH) * fH) < 0.025 || abs(fract((u - off) / cw) * cw) < 0.025) alb *= 0.55;
    }
  } else {
    // ---------------- ground floor
    if (kind < 0.5) {
      bool tower = style > 3.5;
      float bw = tower ? 1.6 : max(cw * 1.6, 3.8);
      float nb = max(1.0, floor((FW - 0.8) / bw)), bo = (FW - nb * bw) * 0.5;
      float bu = (u - bo) / bw, bi = floor(bu);
      float sid = ch2(vec2(seed * 31.0 + fid, floor(bi / (tower ? 50.0 : 1.0))));
      vec2 l = vec2((bu - bi - 0.5) * bw, y);
      float top = gH - (tower ? 0.6 : 1.15);
      bool door = !tower && sid < 0.28;
      float bot = door && abs(l.x) < 0.65 ? 0.17 : (tower ? 0.2 : 0.55);
      float hwB = bw * 0.5 - (tower ? 0.04 : 0.28);
      bool inB = bi >= 0.0 && bi < nb;
      if (inB && !tower && y > gH - 1.05 && y < gH - 0.22 && abs(l.x) < bw * 0.5 - 0.1) {
        alb = fasciaCol(ch1(sid * 13.0 + floor(bi / 2.0))) * (0.93 + 0.07 * wiNoise(vec2(u * 0.3, 1.0))); rough = 0.45; nT = vec3(0.0, 0.0, 1.0);
      } else if (inB && abs(l.x) < hwB && y > bot && y < top) {
        float dep = 0.28;
        vec2 g = vec2(l.x, y) - vec2(vt, vv) / vn * dep;
        nT = vec3(0.0, 0.0, 1.0);
        if (abs(g.x) > hwB || g.y > top || g.y < bot) { alb = wallC * (g.y > top ? 0.45 : 0.75); ao = 0.85; }
        else {
          bool shutter = !tower && sid > 0.3 && sid < 0.55;
          float e = min(hwB - abs(g.x), min(top - g.y, g.y - bot));
          if (e < 0.06 || (!tower && abs(g.x) < 0.03 && !door)) { alb = sl(vec3(0.16, 0.16, 0.17)); rough = 0.4; metal = 0.5; }
          else if (shutter) {
            float rib = 0.5 + 0.5 * sin(g.y * 6.2831 / 0.09);
            alb = sl(vec3(0.55, 0.56, 0.57)) * (0.75 + 0.25 * rib) * (0.85 + 0.2 * wiNoise(vec2(g.x * 2.0, g.y * 0.6))); rough = 0.55; metal = 0.6;
            nT = normalize(vec3(0.0, cos(g.y * 6.2831 / 0.09) * 0.35, 1.0));
          } else {
            // shop window: dark interior with display blocks; lit while the block has power
            float shelf = 0.4 + 0.6 * smoothstep(top, bot, g.y);
            alb = vec3(0.025 + 0.02 * shelf); rough = 0.04;
            float lit = step(sid, tower ? 0.9 : 0.62) * step(ch1(sid * 7.0), lvl) * step(0.004, lvl);
            vec3 lc = tower ? vec3(0.95, 0.9, 0.8) : (ch1(sid * 3.0) < 0.5 ? vec3(1.0, 0.82, 0.6) : vec3(0.85, 0.92, 1.0));
            emis = lc * lit * uLitK * (0.55 + 0.6 * shelf) * (1.0 - 0.8 * uDay);
            ao = 0.7 + 0.3 * smoothstep(0.0, 0.25, e);
          }
        }
      } else {
        // pilasters / plinth: stone base
        alb = mix(wallC, sl(vec3(0.5, 0.49, 0.47)), style > 3.5 ? 0.6 : 0.35) * (0.8 + 0.2 * streak);
        if (y < 0.6) alb *= 0.8;
      }
    } else if (y < gH && kind < 1.5 && style > 3.5) {
      alb = sl(vec3(0.5, 0.5, 0.49));
    }
    // ground-floor ledge
    if (abs(y - gH) < 0.12 && kind < 1.5) { alb = sl(vec3(0.68, 0.66, 0.62)) * 0.92; nT = vec3(0.0, 0.0, 1.0); }
  }
  vec3 B = vec3(0.0, 1.0, 0.0);
  vec3 Tn = horiz ? vec3(1.0, 0.0, 0.0) : T;
  vec3 Bn = horiz ? vec3(0.0, 0.0, -1.0) : B;
  nW = normalize(Tn * nT.x * 0.9 + Bn * nT.y * 0.9 + N * nT.z);
}
`;

export function facadeMaterial(tex: TexSet, blk: THREE.DataTexture) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, envMapIntensity: 1 });
  const U = {
    uBlk: { value: blk }, uBrickD: { value: tex["brick.diff"] }, uBrickN: { value: tex["brick.nor"] },
    uConcD: { value: tex["concrete.diff"] }, uGranD: { value: tex["granular.diff"] },
    uDay: { value: 1 }, uOcc: { value: 0.5 }, uLitK: { value: 3.2 }, uHome: { value: 0 }, uHomeCut: { value: 0 }, uDirt: { value: 1 },
    uHomeC: { value: new THREE.Vector3(...HOME_WINDOW.center) }, uHomeHS: { value: new THREE.Vector2(HOME_WINDOW.width / 2, HOME_WINDOW.height / 2) },
  };
  m.userData.u = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${FACADE_VERT_HEAD}`)
      .replace("#include <project_vertex>", `#include <project_vertex>\n${FACADE_VERT_BODY}`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\n${FACADE_FRAG_HEAD}`)
      .replace("#include <map_fragment>", `
        vec3 fAlb; float fRough, fMetal, fAO, fCut; vec3 fEmis, fNW;
        cityFacade(vWP, normalize(vWN), normalize(cameraPosition - vWP), fAlb, fRough, fMetal, fEmis, fAO, fNW, fCut);
        if (fCut > 0.5) discard;
        diffuseColor.rgb = fAlb;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = fRough;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = fMetal;")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize((viewMatrix * vec4(fNW, 0.0)).xyz);")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = fEmis;")
      .replace("#include <aomap_fragment>", "#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= fAO; reflectedLight.indirectSpecular *= fAO; reflectedLight.directDiffuse *= mix(1.0, fAO, 0.5);");
  };
  m.customProgramCacheKey = () => "last-facade-v1";
  return m;
}

// ================================================================ ground: roads, sidewalks, lamp pools
const GROUND_FRAG_HEAD = /* glsl */ `
varying vec3 vWP; varying vec3 vWN;
uniform sampler2D uAsph, uAsphN, uConcD, uGranD, uPebD;
uniform float uDay, uPool, uWet;
${NOISE_GLSL}
${BLOCK_GLSL}
// lamp light pool from the lamps of the 2 blocks next to a street side (spacing like cityGeo.lampSpots)
float poolAt(vec2 xz) {
  float s = 0.0;
  vec2 k = floor(xz / 80.0);
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) {
    vec2 o = (k + vec2(float(a), float(b))) * 80.0;
    vec4 bl = blkAt(o + 40.0);
    if (bl.g < 0.01) continue;
    float lv = bl.g;
    for (int t = 0; t < 2; t++) {
      float tt = t == 0 ? 22.0 : 58.0;
      vec2 L0 = o + vec2(tt, 4.75), L1 = o + vec2(tt, 75.25), L2 = o + vec2(4.75, tt), L3 = o + vec2(75.25, tt);
      s += lv * (1.0 / (1.0 + dot(xz - L0, xz - L0) / 30.0) + 1.0 / (1.0 + dot(xz - L1, xz - L1) / 30.0)
               + 1.0 / (1.0 + dot(xz - L2, xz - L2) / 30.0) + 1.0 / (1.0 + dot(xz - L3, xz - L3) / 30.0));
    }
  }
  return s;
}
void cityGround(vec3 P, vec3 N, out vec3 alb, out float rough, out vec3 nT, out vec3 emis) {
  vec2 xz = P.xz;
  vec2 kk = floor(xz / 80.0 + 0.5);
  vec2 d = xz - kk * 80.0;              // offset from the nearest street centrelines (x: N-S street, y: E-W street)
  vec2 a = abs(d);
  nT = vec3(0.0, 0.0, 1.0); emis = vec3(0.0); rough = 0.9;
  bool vert = abs(N.y) < 0.5;
  bool cornerRoad = a.x > 6.0 && a.y > 6.0 && a.x < 9.0 && a.y < 9.0 && length(vec2(9.0) - a) > 3.0;
  bool road = (a.x < 6.0 || a.y < 6.0 || cornerRoad) && P.y < 0.07 && !vert;
  float big = wiFbm(xz * 0.03);
  if (vert) {
    // curb face: granite
    alb = sl(vec3(0.55, 0.55, 0.53)) * (0.85 + 0.2 * wiNoise(xz * 3.0 + P.y * 9.0)); rough = 0.75;
  } else if (road) {
    vec2 st = xz / 3.2;
    alb = texture2D(uAsph, st).rgb * 0.9;
    nT = texture2D(uAsphN, st).xyz * 2.0 - 1.0; nT.xy *= 0.8;
    alb *= 0.86 + 0.22 * big;
    // tyre tracks and oil in the lanes
    float along = a.x < 6.0 && a.y > 6.0 ? d.x : d.y;      // across-street coordinate of this street
    float lane = abs(abs(along) - 3.0);
    alb *= 1.0 - 0.08 * smoothstep(1.4, 0.6, abs(lane - 0.9)) - 0.12 * smoothstep(0.5, 0.0, lane) * (0.5 + 0.5 * wiNoise(xz * 0.7));
    // repair patches
    vec2 pc = floor(xz / 7.0);
    float ph = ch2(pc + 3.0);
    vec2 pl = fract(xz / 7.0) - 0.5;
    if (ph < 0.12 && max(abs(pl.x), abs(pl.y)) < 0.32) alb *= 0.82;
    // cracks
    float cr = abs(wiNoise(xz * 0.35 + 11.0) + 0.5 * wiNoise(xz * 1.3));
    alb *= 1.0 - 0.35 * smoothstep(0.035, 0.0, cr) * smoothstep(0.1, 0.5, wiNoise(xz * 0.08));
    // manholes (in the lanes, every ~37 m)
    float mz = (a.x < 6.0 && a.y > 6.0) ? d.y : d.x;
    float mo = (a.x < 6.0 && a.y > 6.0) ? d.x : d.y;
    vec2 mh = vec2(mod(mz + 18.5, 37.0) - 18.5, mo - 1.6 * sign(mo + 0.001));
    float mr = length(mh);
    if (mr < 0.32 && !(a.x < 6.0 && a.y < 6.0)) {
      alb = sl(vec3(0.2, 0.19, 0.18)) * (0.8 + 0.3 * step(0.5, fract((mh.x + mh.y) * 7.0))); rough = 0.6;
      nT = vec3(0.0, 0.0, 1.0);
    } else if (mr < 0.36) alb *= 0.6;
    // markings
    float paint = 0.0;
    bool ns = a.x < 6.0 && a.y > 6.0, ew = a.y < 6.0 && a.x > 6.0;
    if (ns || ew) {
      float ac = ns ? d.x : d.y;          // across the street
      float al = ns ? d.y : d.x;          // along the street
      float aal = abs(al);
      // centre dashes
      if (aal > 14.0 && abs(ac) < 0.07 && fract(al / 6.0) < 0.5) paint = 1.0;
      // zebra crossing
      if (aal > 6.8 && aal < 10.8 && abs(ac) < 5.5 && fract(ac / 1.0) < 0.5) paint = 1.0;
      // stop line on the incoming half (right-hand traffic)
      if (aal > 11.4 && aal < 11.8 && ac * sign(al) * (ns ? -1.0 : 1.0) < 0.0 && abs(ac) < 5.8) paint = 1.0;
      // edge lines
      if (aal > 11.0 && abs(abs(ac) - 5.6) < 0.06) paint = 1.0;
    }
    if (paint > 0.0) {
      // worn but whole: a soft broad fade plus fine grain (no holes punched through the stripes)
      float wear = 0.8 + 0.12 * (wiNoise(xz * 0.7) * 0.5 + 0.5) + 0.08 * (wiNoise(xz * 9.0) * 0.5 + 0.5);
      alb = mix(alb, sl(vec3(0.86, 0.85, 0.8)), 0.9 * wear); rough = 0.7;
    }
  } else {
    // sidewalk: concrete slabs, granite curb band, block paving inside
    vec2 st = xz / 2.6;
    float c = dot(texture2D(uConcD, st).rgb, vec3(0.333));
    vec2 sl2 = fract(xz / 1.5);
    float joint = smoothstep(0.012, 0.0, min(min(sl2.x, 1.0 - sl2.x), min(sl2.y, 1.0 - sl2.y)));
    float tile = ch2(floor(xz / 1.5));
    alb = sl(vec3(0.62, 0.61, 0.58)) * (0.7 + 0.5 * c) * (0.92 + 0.1 * tile) * (1.0 - 0.45 * joint);
    alb *= 0.9 + 0.15 * big;
    float edge = min(a.x, a.y);
    if (edge < 6.3 || (a.x < 9.3 && a.y < 9.3 && length(vec2(9.0) - a) < 3.3)) { alb = sl(vec3(0.58, 0.58, 0.56)) * (0.85 + 0.2 * wiNoise(xz * 5.0)); }
    rough = 0.85;
  }
  // street lamp pools
  float pool = uPool > 0.0 ? poolAt(xz) : 0.0;
  emis = alb * vec3(1.0, 0.78, 0.55) * pool * uPool;
}
`;

export const groundUniforms = (tex: TexSet, blk: THREE.DataTexture) => ({
  uBlk: { value: blk }, uAsph: { value: tex["asphalt.diff"] }, uAsphN: { value: tex["asphalt.nor"] },
  uConcD: { value: tex["concrete.diff"] }, uGranD: { value: tex["granular.diff"] }, uPebD: { value: tex["pebbles.diff"] },
  uDay: { value: 1 }, uPool: { value: 0 }, uWet: { value: 0 },
});
/** ground material; `pushBack` = polygon offset away from the camera (the road plane under the raised sidewalks) */
export function groundMaterial(U: ReturnType<typeof groundUniforms>, pushBack = false) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, polygonOffset: pushBack, polygonOffsetFactor: pushBack ? 2 : 0, polygonOffsetUnits: pushBack ? 4 : 0 });
  m.userData.u = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP; varying vec3 vWN;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\n${GROUND_FRAG_HEAD}`)
      .replace("#include <map_fragment>", `
        vec3 gAlb, gNT, gEmis; float gRough;
        cityGround(vWP, normalize(vWN), gAlb, gRough, gNT, gEmis);
        diffuseColor.rgb = gAlb;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = gRough;")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec3 wn = normalize(vWN); vec3 wt = abs(wn.y) > 0.5 ? vec3(1.0, 0.0, 0.0) : normalize(cross(vec3(0.0, 1.0, 0.0), wn));
          vec3 wb = cross(wn, wt);
          normal = normalize((viewMatrix * vec4(normalize(wt * gNT.x + wb * gNT.y + wn * gNT.z), 0.0)).xyz); }`)
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = gEmis;");
  };
  m.customProgramCacheKey = () => "last-ground-v1";
  return m;
}

// ================================================================ furniture
const FURN_VERT_HEAD = /* glsl */ `attribute float aE; varying float vE; varying float vLv; uniform sampler2D uBlk; uniform float uLampLv;
vec4 blkAtV(vec2 xz) { vec2 ij = floor(xz / ${CITY.P.toFixed(1)}) + ${(CITY.TEX / 2).toFixed(1)}; return texture2D(uBlk, (ij + 0.5) / ${CITY.TEX.toFixed(1)}); }`;
/** street lamps (instanced): galvanised grey, lens emissive by the block's lamp level (G) */
export function lampMaterial(blk: THREE.DataTexture) {
  const m = new THREE.MeshStandardMaterial({ color: "#7d8284", roughness: 0.55, metalness: 0.6 });
  const U = { uBlk: { value: blk }, uLampLv: { value: 1 }, uLampK: { value: 9 } };
  m.userData.u = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\n${FURN_VERT_HEAD}`)
      .replace("#include <project_vertex>", `#include <project_vertex>
        vE = aE;
        #ifdef USE_INSTANCING
          vec3 ip = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #else
          vec3 ip = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        #endif
        vLv = blkAtV(ip.xz).g * uLampLv;`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vE; varying float vLv; uniform float uLampK;")
      .replace("#include <map_fragment>", "#include <map_fragment>\nif (vE > 0.5) diffuseColor.rgb = vec3(0.6, 0.6, 0.58);")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = vE > 0.5 ? vec3(1.0, 0.8, 0.58) * vLv * uLampK : vec3(0.0);");
  };
  m.customProgramCacheKey = () => "last-lamp-v1";
  return m;
}
/** traffic signals (instanced): dark green-black housings; amber lens blinks (uAmber 0..1) */
export function signalMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: "#2a2f2c", roughness: 0.6, metalness: 0.3 });
  const U = { uAmber: { value: 0 } };
  m.userData.u = U;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aE; varying float vE;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvE = aE;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vE; uniform float uAmber;")
      .replace("#include <map_fragment>", `#include <map_fragment>
        if (vE > 0.5) diffuseColor.rgb = vE < 1.5 ? vec3(0.09, 0.015, 0.01) : vE < 2.5 ? vec3(0.12, 0.06, 0.0) : vec3(0.01, 0.06, 0.04);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vE > 0.5 ? 0.15 : roughness;")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = (vE > 1.5 && vE < 2.5) ? vec3(1.0, 0.55, 0.05) * uAmber * 7.0 : vec3(0.0);");
  };
  m.customProgramCacheKey = () => "last-signal-v1";
  return m;
}
