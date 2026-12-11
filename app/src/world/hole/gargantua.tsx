// What If 07 "Black Hole" v2: the THREE-DIMENSIONAL black hole, its accretion disk and the stars (one full-screen shader).
//   <Gargantua at r tilt roll t ... />        WORLD mode: a hole at a world position with a world radius. A moving camera sees
//                                             real perspective and parallax (the disk opens / closes, slides past the stars).
//   <Gargantua dir size t ... />              AT INFINITY (drop-in for <HoleSky dir size redden gain stars band>): `size` =
//                                             angular RADIUS of the black ball in degrees, 0 (no hole, only stars) .. 178 (above 90 you look back out of the hole: the sky is a shrinking cone; its stars thin out above ~155).
//     at, r      centre and the radius of the event horizon (world units). The black ball you SEE is 2.6 x r (light bends),
//                the disk reaches `outer` x r. Good distances: 25..60 x r.
//     tilt       degrees the camera is above the disk plane (default 14; 2-5 = grazing, 90 = face on), roll = the disk's lean
//                in the picture (default 24: the right end is up; negative = the left end). Both are fixed to the WORLD (a moving camera
//                really changes the view).
//     face       world mode: the camera position tilt / roll are measured from (default: the camera at the shot's first frame; give the same
//                `face` in neighbouring shots to keep the hole's attitude)
//     t          seconds (rotation only). spin = rad/s at the inner edge (default 0.42)
//     disk       0..1 strength of the disk; 0 = a naked hole that only bends starlight. einstein = extra smeared starlight
//                round the ball (default 0; use ~1 together with disk = 0)
//     inner, outer   disk edges in r (defaults 2.9, 13); heat = brightness; doppler 0..1 = how much the side coming toward us
//                is brighter (default 0.6, 1 = full physics); photon = the thin photon ring;
//                density = how opaque the gas is (default 2.4; ~7 for a low flight over it, so nothing shines through)
//     res        size of the sky's own buffer relative to the supersampled picture (0.75 = 1.5 x the output; all detail in it is
//                wider than a pixel, so nothing aliases); 1 = 1.8 x slower, hardly sharper
//     stars, band, bandAxis, gain, redden, env   the sky: star brightness, Milky Way strength and pole, overall gain, red tint
//   <GargSky stars band />                    only the stars
//   <GargLights from? key_? keyI? hole? ... />  hard warm key light from the disk's side + a red-orange wash, very little fill
//   <FarStar at r />                          a Sun: glowing ball with limb darkening and a soft corona (world position / radius)
// How: for every pixel the light ray is integrated through the Schwarzschild metric (a = -3/2 h^2 p / r^5, r_s = 1, RK4) and the
// glowing gas of the disk is summed along the bent ray: the far side of the disk therefore arches over and under the ball and
// the photon ring appears by itself. The gas pattern = a tileable noise texture with mip-maps, read in several rings that each
// turn rigidly at their own orbital speed (so nothing winds up) -> no detail below a pixel, no sparkle, a pure function of t.
// Stars are drawn at a constant size on screen (>= 2.5 px) at their lensed position, via the derivative of the bent ray.
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { StageCtx } from "../../engine/context";
import { useSceneState } from "../../engine/assets";
import type { GradeParams } from "../../engine/grade";

export type V3 = [number, number, number];
const D2R = Math.PI / 180;

// ---------------------------------------------------------------- the gas noise, baked once per renderer (2048 x 1024, mip-mapped)
const BAKE = /* glsl */ `
precision highp float; varying vec2 vUv;
float h2(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float pn(vec2 p, vec2 per, float s) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 a = mod(i, per) + s, b = mod(i + 1.0, per) + s;
  return mix(mix(h2(a), h2(vec2(b.x, a.y)), f.x), mix(h2(vec2(a.x, b.y)), h2(b), f.x), f.y); }
float fb(vec2 uv, vec2 per, int oc, float s, float g) { float v = 0.0, a = 0.5, w = 0.0;
  for (int i = 0; i < 7; i++) { if (i >= oc) break; v += a * pn(uv * per, per, s + float(i) * 17.0); w += a; per *= 2.0; a *= g; } return v / w; }
float rg(vec2 uv, vec2 per, int oc, float s, float g) { float v = 0.0, a = 0.5, w = 0.0;
  for (int i = 0; i < 7; i++) { if (i >= oc) break; v += a * (1.0 - abs(2.0 * pn(uv * per, per, s + float(i) * 13.0) - 1.0)); w += a; per *= 2.0; a *= g; } return v / w; }
void main() {
  vec2 w1 = vec2(fb(vUv, vec2(6.0, 6.0), 4, 3.0, 0.5), fb(vUv, vec2(7.0, 5.0), 4, 41.0, 0.5)) - 0.5;
  vec2 w2 = vec2(fb(vUv, vec2(34.0, 9.0), 4, 73.0, 0.55), fb(vUv, vec2(30.0, 8.0), 4, 97.0, 0.55)) - 0.5;
  vec2 u = vUv + w1 * vec2(0.10, 0.10) + w2 * vec2(0.012, 0.022);
  float a = 0.55 * rg(u, vec2(5.0, 18.0), 5, 5.0, 0.55) + 0.45 * fb(u, vec2(7.0, 26.0), 5, 23.0, 0.6);   /* long filaments */
  float b = fb(vUv + w1 * vec2(0.06, 0.08) + w2 * vec2(0.006, 0.01), vec2(14.0, 88.0), 3, 61.0, 0.6);    /* fine strands */
  float c = fb(vUv + w1 * 0.15, vec2(5.0, 4.0), 5, 131.0, 0.5);                                         /* big clouds */
  float d = fb(vUv + w2 * vec2(0.03, 0.12), vec2(26.0, 6.0), 5, 151.0, 0.55);                             /* billows */
  gl_FragColor = vec4(a, b, c, d);
}`;
const bakeCache = new WeakMap<THREE.WebGLRenderer, THREE.WebGLRenderTarget>();
const gasNoise = (gl: THREE.WebGLRenderer) => {
  let rt = bakeCache.get(gl);
  if (rt) return rt.texture;
  rt = new THREE.WebGLRenderTarget(2048, 1024, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4 });
  const m = new THREE.ShaderMaterial({ vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: BAKE, depthTest: false, depthWrite: false });
  const g = new THREE.PlaneGeometry(2, 2), sc = new THREE.Scene(), q = new THREE.Mesh(g, m);
  q.frustumCulled = false; sc.add(q);
  const prev = gl.getRenderTarget();
  gl.setRenderTarget(rt); gl.render(sc, new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)); gl.setRenderTarget(prev);
  m.dispose(); g.dispose();
  bakeCache.set(gl, rt);
  return rt.texture;
};

// ---------------------------------------------------------------- the picture
const VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vec4 v = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0);
  v /= v.w;
  vDir = transpose(mat3(viewMatrix)) * (v.xyz / max(abs(v.z), 1e-6));
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;
const FRAG = /* glsl */ `
precision highp float;
uniform mat3 uW2H; uniform vec3 uC; uniform vec3 uBandAx; uniform sampler2D uN;
uniform float uHole, uDisk, uRin, uRout, uSpin, uT, uHeat, uDop, uPhoton, uEin, uDens, uStars, uBand, uPx, uBuf, uRed, uK;
varying vec3 vDir;
#define PI 3.14159265
/* ------------------------------------------------ sky */
float h1(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h1(i), h1(i + vec3(1,0,0)), f.x), mix(h1(i + vec3(0,1,0)), h1(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h1(i + vec3(0,0,1)), h1(i + vec3(1,0,1)), f.x), mix(h1(i + vec3(0,1,1)), h1(i + vec3(1,1,1)), f.x), f.y), f.z); }
/* fbm whose octaves fade out before they get smaller than fp (radians per pixel of the bent picture) */
float fbL(vec3 p, float q, float fp) { float v = 0.0, a = 0.5, w = 0.0;
  for (int i = 0; i < 6; i++) { float k = a * (1.0 - smoothstep(0.12, 0.45, q * fp)); v += k * n3(p * q + float(i) * 7.31); v += (a - k) * 0.5; w += a; q *= 2.13; a *= 0.56; }
  return v / w; }
vec3 bb(float T) {            /* star colours: 2800 K .. 14000 K, gently saturated */
  vec3 c = T < 0.5 ? mix(vec3(1.0, 0.62, 0.36), vec3(1.0, 0.93, 0.84), smoothstep(0.0, 0.5, T)) : mix(vec3(1.0, 0.93, 0.84), vec3(0.62, 0.76, 1.0), smoothstep(0.5, 1.0, T));
  return c; }
vec3 gDx, gDy; vec4 gInv; float gFp;   /* the bent ray's change per buffer pixel */
vec3 faceDir(vec2 w, float face) { vec2 t = tan(w * 0.785398);
  return normalize(face < 0.5 ? vec3(1.0, t) : face < 1.5 ? vec3(-1.0, t) : face < 2.5 ? vec3(t.x, 1.0, t.y) : face < 3.5 ? vec3(t.x, -1.0, t.y) : face < 4.5 ? vec3(t, 1.0) : vec3(t, -1.0)); }
/* stars: N cells per cube face, one jittered star per cell, 2 x 2 cells looked at, so no grid can be seen */
vec3 layer(vec3 d, float N, float dens, float lo, float hi, float pw, float halo, float seed) {
  vec3 a = abs(d); vec2 uv; float face;
  if (a.x >= a.y && a.x >= a.z) { uv = d.yz / a.x; face = d.x > 0.0 ? 0.0 : 1.0; }
  else if (a.y >= a.z) { uv = d.xz / a.y; face = d.y > 0.0 ? 2.0 : 3.0; }
  else { uv = d.xy / a.z; face = d.z > 0.0 ? 4.0 : 5.0; }
  vec2 g = (atan(uv) / 0.785398 * 0.5 + 0.5) * N, c = floor(g - 0.5);
  float cell = 1.5708 / N, fade = 1.0 - smoothstep(0.2, 0.5, gFp / uBuf * (halo > 0.0 ? 9.0 : 3.2) / cell);
  if (fade <= 0.0) return vec3(0.0);
  vec3 sum = vec3(0.0);
  for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) {
    vec2 cc = c + vec2(float(i), float(j));
    if (cc.x < 0.0 || cc.y < 0.0 || cc.x >= N || cc.y >= N) continue;
    vec3 k = vec3(cc + 1.0, face * 17.0 + seed);
    if (h1(k) > dens) continue;
    vec2 sp = clamp(cc + vec2(h1(k + 11.3), h1(k + 23.7)), vec2(0.12), vec2(N - 0.12));
    vec3 dl = faceDir(sp / N * 2.0 - 1.0, face) - d;
    vec2 q = vec2(dot(dl, gDx), dot(dl, gDy));
    float px = length(vec2(gInv.x * q.x + gInv.y * q.y, gInv.y * q.x + gInv.z * q.y)) * uBuf;   /* output pixels from the star */
    float m = pow(h1(k + 37.1), pw), F = mix(lo, hi, m);
    float v = exp(-px * px / (2.0 * 1.08 * 1.08)) * (1.0 - smoothstep(3.0, 4.0, px));
    if (halo > 0.0) { float rr = 1.10 + 0.38 * m; v = exp(-px * px / (2.0 * rr * rr)) + halo * m * (0.10 * exp(-px * 0.55) + 0.016 * exp(-px * 0.20)) * (1.0 - smoothstep(16.0, 26.0, px)); }
    float w = h1(k + 51.9);
    vec3 col = bb(w < 0.18 ? w * 1.6 : 0.3 + 0.7 * pow(w, 1.4));
    sum += mix(vec3(1.0), col, halo > 0.0 ? 0.9 : 0.6) * F * v;
  }
  return sum * fade;
}
vec3 sky(vec3 d, float flux, float crowd) {
  float b = dot(d, uBandAx);
  float wob = (fbL(d + 3.7, 2.1, gFp) - 0.5) * 0.22, bb1 = b + wob;
  float e = exp(-bb1 * bb1 / 0.030), eW = exp(-b * b / 0.16);
  float cl = fbL(d + 11.0, 3.4, gFp);                                     /* loose clusters and voids */
  float dens = clamp(0.24 + 0.75 * smoothstep(0.36, 0.72, cl) * 0.6 + 0.55 * e * uBand, 0.0, 1.0);
  float dust = smoothstep(0.42, 0.64, fbL(d * vec3(1.0, 1.3, 1.0) + 5.0, 5.2, gFp)) * exp(-pow((b + wob * 1.6) / 0.11, 2.0));
  vec3 c = layer(d, 190.0, dens, 0.035, 0.22, 2.0, 0.0, 1.0) * (1.0 - 0.75 * dust);
  c += layer(d, 84.0, dens * 0.8, 0.12, 0.95, 3.0, 0.0, 5.0) * (1.0 - 0.5 * dust);
  c += layer(d, 25.0, 0.25 + 0.3 * dens, 0.5, 4.2, 3.6, 1.0, 9.0);
  c *= uStars * clamp(flux, 0.0, 2.4) * crowd;
  if (uBand > 0.001) {
    float f1 = fbL(d + 2.0, 3.3, gFp), f2 = fbL(d + 9.0, 8.0, gFp);
    vec3 glow = mix(vec3(0.020, 0.019, 0.024), vec3(0.080, 0.064, 0.052), e * smoothstep(0.3, 0.75, f1)) * (0.35 * eW + e) * smoothstep(0.28, 0.75, f1 * 0.6 + f2 * 0.4);
    glow *= 1.0 - 0.9 * dust;
    float neb = smoothstep(0.60, 0.86, fbL(d + 21.0, 4.1, gFp)) * e;
    glow += vec3(0.034, 0.011, 0.012) * neb * f2;
    c += glow * uBand;
  }
  return c;
}
/* ------------------------------------------------ the disk */
const float VT = 1.25, BW = 0.34;                 /* log-radius per texture tile; log-radius between two turning rings */
float omega(float r) { return uSpin * pow(max(r / uRin, 0.2), -1.5); }
vec4 ringTap(float k, float a, float lr, vec2 off, float mul, vec2 gx, vec2 gy) {
  float ph = (a - omega(uRin * exp((k + 0.5) * BW)) * uT) / (2.0 * PI);
  return textureGrad(uN, vec2(ph * mul + k * 0.377, (lr / VT + ph) * mul + k * 0.233) + off, gx * mul, gy * mul);
}
vec4 gas(float a, float lr, vec2 off, float mul, vec2 gx, vec2 gy) {
  float x = lr / BW + 4.0, k = floor(x), f = smoothstep(0.32, 0.68, x - k);
  if (f <= 0.0) return ringTap(k - 4.0, a, lr, off, mul, gx, gy);
  if (f >= 1.0) return ringTap(k - 3.0, a, lr, off, mul, gx, gy);
  vec4 A = ringTap(k - 4.0, a, lr, off, mul, gx, gy), B = ringTap(k - 3.0, a, lr, off, mul, gx, gy);
  return 0.5 + (mix(A, B, f) - 0.5) / sqrt(f * f + (1.0 - f) * (1.0 - f));
}
vec3 heatCol(float x) {                             /* 0 = deep red .. 1 = warm white */
  vec3 c = mix(vec3(0.30, 0.022, 0.004), vec3(1.0, 0.20, 0.028), smoothstep(0.0, 0.34, x));
  c = mix(c, vec3(1.0, 0.50, 0.16), smoothstep(0.28, 0.62, x));
  return mix(c, vec3(1.0, 0.84, 0.62), smoothstep(0.58, 1.05, x)); }
/* returns light (rgb) and extinction (a) per unit length at p; v = ray direction (away from the camera), fp = pixel size there */
vec4 disk(vec3 p, vec3 v, float fp, float ds) {
  float r = length(p.xz);
  if (r < uRin * 0.8 || r > uRout * 1.12) return vec4(0.0);
  float lr = log(r / uRin), a = atan(p.z, p.x), sC = r * 0.0105, sH = r * 0.040, y = abs(p.y);
  if (y > sH * 3.2) return vec4(0.0);
  bool sheet = y < sC * 3.6;
  /* pixel footprint and step length on the texture: u = angle / 2pi, v = log r / VT + u */
  vec2 er = p.xz / r, vh = v.xz;
  vec2 e1 = vec2(-vh.y, vh.x) / max(length(vh), 1e-3) * fp, e2 = vh * max(ds * 0.85, fp);
  vec2 et = vec2(-er.y, er.x);
  vec2 gx = vec2(dot(e1, et) / (2.0 * PI), dot(e1, er) / VT) / r, gy = vec2(dot(e2, et) / (2.0 * PI), dot(e2, er) / VT) / r;
  gx.y += gx.x; gy.y += gy.x;
  vec4 g = gas(a, lr, vec2(0.0, p.y / r * 0.9), 1.0, gx, gy);
  /* radial build: soft inner rim, two gaps, a ragged fading outer rim */
  float edge = lr + (g.z - 0.5) * 0.10, lo = log(uRout / uRin);
  float prof = smoothstep(-0.05, 0.12, edge) * (1.0 - smoothstep(lo * 0.52, lo * 1.0, lr + (g.z - 0.5) * 0.55));
  prof *= 1.0 - 0.62 * exp(-pow((edge - lo * 0.36) / 0.035, 2.0)) - 0.45 * exp(-pow((edge - lo * 0.60) / 0.05, 2.0));
  float near = 1.0 - smoothstep(0.02, 0.10, fp / r);
  /* fine threads lie on the sheet itself: read them where this ray meets the mid-plane, so the thickness does not smear them */
  float cs = max(abs(v.y) / max(length(v), 1e-3), 0.02), so = clamp(p.y / (v.y < 0.0 ? min(v.y, -0.02) : max(v.y, 0.02)), -0.22 * r, 0.22 * r);
  vec2 q2 = p.xz - v.xz * so; float rq = max(length(q2), 0.5); vec2 eq = q2 / rq, eu = vec2(-eq.y, eq.x), e3 = vh / max(length(vh), 1e-3) * fp / cs;
  float aq = atan(q2.y, q2.x), lq = log(rq / uRin);
  gx = vec2(dot(e1, eu) / (2.0 * PI), dot(e1, eq) / VT) / rq; gy = vec2(dot(e3, eu) / (2.0 * PI), dot(e3, eq) / VT) / rq; gx.y += gx.x; gy.y += gy.x;
  vec4 gd = sheet ? gas(aq, lq, vec2(0.31, 0.17), 3.0, gx, gy) : vec4(0.5);
  float near2 = 1.0 - smoothstep(0.0025, 0.011, fp / r);              /* finer threads only where a pixel can show them */
  vec4 gf2 = near2 > 0.01 && sheet ? gas(aq, lq, vec2(0.13, 0.41), 11.0, gx, gy) : vec4(0.5);
  float fil = 0.62 * g.x + 0.24 * g.y + 0.27 * (gd.x - 0.5) * near + 0.10 * (gd.y - 0.5) + 0.16 * (g.z - 0.5) + near2 * (0.15 * (gf2.x - 0.5) + 0.05 * (gf2.y - 0.5));
  float F = smoothstep(0.30, 0.66, fil);
  float yy = (p.y - r * 0.014 * (g.w - 0.5)) / sC;
  float core = exp(-0.5 * yy * yy) * (0.14 + 0.86 * F);
  float puff = exp(-0.5 * p.y * p.y / (sH * sH)) * smoothstep(0.50, 0.80, 0.6 * g.w + 0.4 * g.z) * 0.14 / max(uDens, 1.0) * max(1.0 - y / (sH * 3.2), 0.0);
  float rho = (core + puff) * prof;
  if (rho < 1e-5) return vec4(0.0);
  /* the gas flies round: the side coming toward us is bluer and brighter */
  float beta = sqrt(0.5 / max(r - 1.0, 0.6));
  float ct = dot(vec3(-er.y, 0.0, er.x), -v) / max(length(v), 1e-3);
  float dop = sqrt(max(1.0 - beta * beta, 0.05)) / (1.0 - beta * ct);
  float grav = sqrt(max(1.0 - 1.15 / r, 0.04)) / sqrt(1.0 - 1.15 / 4.0);
  float gf = pow(dop, uDop) * grav;
  float heat = pow(uRin / r, 0.80) * (0.72 + 0.50 * F) * pow(gf, 0.8);
  float lane = smoothstep(0.56, 0.74, 0.5 * g.z + 0.5 * gd.w + 0.25 * (g.y - 0.5)) * smoothstep(0.1, 0.5, lr);      /* cold dust lanes: they block, they do not shine */
  float I = uHeat * pow(uRin / r, 1.65) * pow(gf, 2.6) * (0.10 + 1.15 * F * F + 2.6 * pow(clamp(fil * 1.08, 0.0, 1.0), 6.0)) * (1.0 - 0.80 * lane);
  float arm = smoothstep(0.36, 0.64, 0.7 * g.z + 0.3 * gd.z);                                                        /* broad bright arms and dim lanes: they survive a grazing view */
  I *= mix(1.0, mix(0.22, 1.35, arm), smoothstep(-0.02, 0.45, lr)); heat *= mix(1.0, 0.80 + 0.20 * arm, smoothstep(0.1, 0.6, lr));
  rho *= 1.0 + 1.3 * lane;
  float k = rho / (sC * 2.507) * uDens;               /* uDens = vertical optical depth of the densest gas */
  return vec4(heatCol(clamp(heat * 0.98, 0.0, 1.2)) * I * k, k);
}
float tail(float x, float b) { float r = sqrt(x * x + b * b); return b / max(r * (r + x), 1e-6) - 0.5 * b * x / max(r * r * r, 1e-6); }
void main() {
  vec3 d0 = normalize(vDir), dir = d0, col = vec3(0.0), T = vec3(1.0);
  float sky1 = 1.0, flux = 1.0, rim = 1.0, open = 1.0;
  if (uHole > 0.5) {
    vec3 d = normalize(uW2H * d0), o = uC, v;
    float ro = length(o), cr = dot(d, o) / ro;
    float lapse = sqrt(max(1.0 - 1.0 / ro, 1e-5));
    v = normalize(d + o / ro * cr * (lapse - 1.0));                         /* a hovering camera's view of directions */
    float x0 = dot(o, v); vec3 cm = o - v * x0; float b = max(length(cm), 1e-4);
    vec3 c0 = cross(o, v); float vr = x0 / ro;
    float bi = length(c0) / sqrt(max(vr * vr + (1.0 - 1.0 / ro) * (1.0 - vr * vr), 1e-6));   /* true impact parameter */
    float R0 = max(uRout * 1.25, 16.0), fp0 = uPx * uBuf;
    vec3 p = o; bool run = ro <= R0;
    if (ro > R0) {
      float ax = abs(x0);
      if (x0 < 0.0 && b < R0) { float X = sqrt(max(R0 * R0 - b * b, 0.0)); p = o + v * (ax - X); float df = tail(X, b) - tail(ax, b); v = normalize(v - cm / b * df); run = true; }
      else { float df = x0 < 0.0 ? 2.0 / b - tail(ax, b) : tail(x0, b); v = normalize(v * cos(df) - cm / b * sin(df)); }
    }
    if (run) {
      float h2 = dot(cross(p, v), cross(p, v)), phi = 0.0, trav = length(p - o);
      bool dead = false, outside = false;
      for (int i = 0; i < 320; i++) {
        float r = length(p);
        if (r < 1.012) { dead = true; break; }
        if (r > R0 * 1.0001 && dot(p, v) > 0.0) { outside = true; break; }
        float sp = length(v), ay = abs(p.y), vy = max(abs(v.y) / sp, 1e-3);
        float ds = r * 0.115;
        if (r < uRout * 1.6) ds = min(ds, max((0.24 * ay + 0.0042 * r) / vy, 0.005 * r));
        if (r < uRout * 1.15 && ay < 0.13 * r) ds = min(ds, mix(0.022, 0.05, smoothstep(0.03, 0.13, ay / r)) * r);
        ds = min(ds, 0.02 + 0.5 * (r - 1.0));
        float dt = ds / sp;
        vec3 k1 = -1.5 * h2 * p / (r * r * r * r * r);
        vec3 p2 = p + v * dt * 0.5, v2 = v + k1 * dt * 0.5; float r2 = length(p2); vec3 k2 = -1.5 * h2 * p2 / (r2 * r2 * r2 * r2 * r2);
        vec3 p3 = p + v2 * dt * 0.5, v3 = v + k2 * dt * 0.5; float r3 = length(p3); vec3 k3 = -1.5 * h2 * p3 / (r3 * r3 * r3 * r3 * r3);
        vec3 p4 = p + v3 * dt, v4 = v + k3 * dt; float r4 = max(length(p4), 0.5); vec3 k4 = -1.5 * h2 * p4 / (r4 * r4 * r4 * r4 * r4);
        vec3 pn = p + dt / 6.0 * (v + 2.0 * v2 + 2.0 * v3 + v4);
        v += dt / 6.0 * (k1 + 2.0 * k2 + 2.0 * k3 + k4);
        phi += sqrt(h2) / (r * r) * dt;
        if (uDisk > 0.001 && T.g > 0.01) {
          vec3 m = 0.5 * (p + pn);
          /* every extra half turn squeezes the picture ~ x e^phi: blur its gas accordingly, drop images thinner than a pixel */
          float fp = fp0 * (trav + 0.5 * ds) * exp(1.15 * max(phi - 2.6, 0.0));
          float ord = 1.0 - smoothstep(5.8, 6.7, phi);
          vec4 g = disk(m, v, fp, ds) * ord;
          if (g.a > 0.0) {
            float tau = g.a * uDisk * ds; vec3 ex = vec3(0.86, 1.0, 1.16) * tau;   /* dust dims blue first */
            vec3 tr = exp(-ex);
            col += T * g.rgb / max(g.a, 1e-5) * (1.0 - exp(-tau));
            T *= tr;
          }
        }
        trav += ds; p = pn;
      }
      if (!outside) { sky1 = 0.0; dead = true; }
      else { v = normalize(v); float x = dot(p, v); vec3 c2 = p - v * x; float b2 = max(length(c2), 1e-4); float df = tail(x, b2); v = normalize(v * cos(df) - c2 / b2 * sin(df)); }
    }
    dir = sky1 > 0.5 ? normalize(v * uW2H) : d0;
    /* photon ring + optional smeared starlight (disk off): functions of the impact parameter, always wider than a pixel */
    float bp = fp0 / uBuf * ro, w = max(0.020, 1.15 * bp), xb = bi - 2.598;
    /* inside the photon sphere the open sky is the cone of OUTWARD rays with bi < 2.598 */
    bool deep = ro < 1.5, facing0 = deep ? cr > 0.0 : cr < 0.0; if (deep) xb = -xb;
    float sa = clamp(2.598076 * lapse / ro, 0.0, 1.0), ca = sqrt(1.0 - sa * sa);
    open = max(0.5 * (deep ? 1.0 - ca : 1.0 + ca), 1e-4);               /* share of the view that is open sky: the whole sky is squeezed into it */
    {
      rim = facing0 ? smoothstep(0.03, 0.12, xb) : 1.0;
      float side = clamp(c0.y / max(length(c0), 1e-4), -1.0, 1.0);
      float lum = mix(1.0, pow(1.0 + 0.55 * side, 1.7), uDop);
      float rg = exp(-pow((xb - 1.3 * w) / w, 2.0)) * (xb > -2.5 * w ? 1.0 : 0.0);
      float facing = facing0 ? 1.0 : 0.0;
      col += T * vec3(1.0, 0.74, 0.46) * rg * uPhoton * lum * uDisk * facing;
      vec3 s = normalize(cm);
      float vari = 0.10 + 1.15 * smoothstep(0.25, 0.8, 0.6 * n3(s * 1.9 + 4.0) + 0.4 * n3(s * 5.5 + 1.0)), q = max(xb, 0.0), xe = xb - 0.55;
      float thr = 0.55 + 0.9 * n3(vec3(s.xy * 2.2 + s.z, xb * 13.0));                       /* fine concentric threads */
      float er = exp(-xe * xe / (xe < 0.0 ? 0.010 : 0.055));
      col += T * facing * uEin * ((vec3(1.0, 0.86, 0.68) * 1.3 * er * vari * thr + vec3(0.75, 0.80, 0.95) * 0.22 * er) + vec3(0.9, 0.78, 0.68) * 0.09 * exp(-q * 1.2) * smoothstep(-0.02, 0.1, xb) * (0.5 + vari) + vec3(1.0, 0.92, 0.8) * rg * 0.7);
    }
  }
  /* the bent ray's change per pixel -> constant-size stars at their lensed places */
  gDx = dFdx(dir); gDy = dFdy(dir);
  float A = dot(gDx, gDx), B = dot(gDx, gDy), C = dot(gDy, gDy), fp1 = uPx * uBuf, e4 = fp1 * fp1 * 0.004;
  float det = max((A + e4) * (C + e4) - B * B, 1e-30);
  gInv = vec4((C + e4) / det, -B / det, (A + e4) / det, 0.0);
  gFp = clamp(sqrt(max(A, C)), fp1 * 0.2, 1.0);
  flux = clamp(fp1 * fp1 / max(sqrt(max(A * C - B * B, 0.0)), 1e-12), 0.0, 2.4); float thin = smoothstep(0.10 * open, 0.40 * open, flux) * rim, crowd = (1.0 - smoothstep(2.0, 5.5, fp1 * fp1 / max(sqrt(max(A * C - B * B, 0.0)), 1e-12)));
  if (sky1 > 0.5 && max(T.r, T.b) > 0.004) col += T * sky(dir, sqrt(flux / open), crowd) * thin;
  float l = dot(col, vec3(0.3, 0.59, 0.11));
  col = mix(col, vec3(1.0, 0.13, 0.05) * l * 1.1, uRed);
  gl_FragColor = vec4(clamp(col * uK, 0.0, 40.0), 1.0);
}`;
/* the finished sky is computed once per frame in its own buffer and laid behind the scene */
const COPY_F = /* glsl */ `
uniform sampler2D uSky; varying vec2 vUv;
void main() { gl_FragColor = vec4(texture2D(uSky, vUv).rgb, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const COPY_V = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
let quad: THREE.PlaneGeometry | null = null;

const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
/** reflections for metal / glass / rock: black space, a warm tilted band of light toward -z */
export function gargEnv(gl: THREE.WebGLRenderer) {
  let t = envCache.get(gl);
  if (t) return t;
  const sc = new THREE.Scene();
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 n = normalize(vec3(0.38, 0.9, 0.2));
      float b = dot(d, n), f = smoothstep(0.1, 0.9, -d.z);
      vec3 c = vec3(0.006, 0.006, 0.008) + vec3(1.0, 0.58, 0.26) * exp(-b * b / 0.012) * f * 3.2 + vec3(1.0, 0.4, 0.15) * exp(-b * b / 0.15) * f * 0.25;
      gl_FragColor = vec4(c, 1.0); }`,
  });
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), m));
  const pm = new THREE.PMREMGenerator(gl);
  t = pm.fromScene(sc, 0, 0.1, 100).texture;
  pm.dispose(); m.dispose();
  envCache.set(gl, t);
  return t;
}

/** distance (in horizon radii) at which a hovering camera sees the black ball with angular radius `deg` */
export const distForSize = (deg: number) => {
  const a = Math.min(178.9, Math.max(0.02, deg)) * D2R, s = Math.sin(a), f = (r: number) => (2.598076 * Math.sqrt(Math.max(0, 1 - 1 / r))) / r;
  let lo = deg <= 90 ? 1.5 : 1.0000001, hi = deg <= 90 ? 1e5 : 1.5;        // f falls with r outside 1.5, rises inside
  for (let i = 0; i < 80; i++) { const m = deg <= 90 ? Math.sqrt(lo * hi) : (lo + hi) / 2; if ((f(m) > s) === (deg <= 90)) lo = m; else hi = m; }
  return (lo + hi) / 2;
};

/** world -> hole frame (rows = the hole's axes; y = the disk's pole) for a nominal line of sight, tilt and roll in degrees */
export const holeFrame = (toCam: THREE.Vector3, tilt: number, roll: number) => {
  const z = toCam.clone().normalize(), up = Math.abs(z.y) > 0.98 ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
  const x = new THREE.Vector3().crossVectors(up, z).normalize(), y = new THREE.Vector3().crossVectors(z, x);
  const b = new THREE.Matrix4().makeBasis(x, y, z);
  const q = new THREE.Matrix4().makeRotationZ(roll * D2R).multiply(new THREE.Matrix4().makeRotationX(tilt * D2R));
  return b.multiply(q);                                                     // hole -> world
};

export type GargantuaProps = {
  at?: V3; r?: number; face?: V3; dir?: V3; size?: number; tilt?: number; roll?: number; t?: number; spin?: number;
  disk?: number; inner?: number; outer?: number; heat?: number; doppler?: number; photon?: number; einstein?: number; density?: number;
  stars?: number; band?: number; bandAxis?: V3; redden?: number; gain?: number; env?: boolean; res?: number;
};
export const Gargantua: React.FC<GargantuaProps> = ({
  at, r = 10, face, dir = [0, 0, -1], size = 14, tilt = 14, roll = 24, t = 0, spin = 0.42,
  disk = 1, inner = 2.9, outer = 13, heat = 4.2, doppler = 0.6, photon = 1.6, einstein = 0, density = 2.4,
  stars = 1, band = 0.5, bandAxis = [0.62, 0.55, 0.56], redden = 0, gain = 1, env = true, res = 0.75,
}) => {
  const st = useContext(StageCtx);
  const { scene, gl, camera } = useThree();
  useSceneState(scene, `garg-bg:${env}`, () => ({ background: new THREE.Color("#000000"), fog: null, ...(env ? { environment: gargEnv(gl), environmentIntensity: 1 } : {}) }));
  const noise = gasNoise(gl);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uW2H: { value: new THREE.Matrix3() }, uC: { value: new THREE.Vector3(0, 0, 40) }, uBandAx: { value: new THREE.Vector3(0, 1, 0) }, uN: { value: null },
      ...Object.fromEntries(["uHole", "uDisk", "uRin", "uRout", "uSpin", "uT", "uHeat", "uDop", "uPhoton", "uEin", "uDens", "uStars", "uBand", "uPx", "uBuf", "uRed", "uK"].map((k) => [k, { value: 0 }])),
    },
    vertexShader: VERT, fragmentShader: FRAG, depthWrite: false, depthTest: false, transparent: false,
  }), []);
  quad ??= new THREE.PlaneGeometry(2, 2);
  const off = useMemo(() => {
    const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    const sc = new THREE.Scene(), q = new THREE.Mesh(quad!, mat); q.frustumCulled = false; sc.add(q);
    const copy = new THREE.ShaderMaterial({ uniforms: { uSky: { value: rt.texture } }, vertexShader: COPY_V, fragmentShader: COPY_F, depthWrite: false, depthTest: false });
    const o = { rt, sc, copy, res: 1, last: "", pre: (_g: unknown) => {} };
    // drawn just before the backdrop itself (like three's Reflector), with the very camera of that draw; skipped when nothing changed
    o.pre = ((g: THREE.WebGLRenderer, _s: THREE.Scene, c: THREE.Camera) => {
      const d = g.getDrawingBufferSize(new THREE.Vector2()), w = Math.round(d.x * o.res), h = Math.round(d.y * o.res);
      mat.uniforms.uBuf.value = 1920 / h;
      const key = JSON.stringify([w, h, c.projectionMatrix.elements, c.matrixWorldInverse.elements, Object.entries(mat.uniforms).filter(([k]) => k !== "uN").map(([, v]) => v.value)]);
      if (key === o.last) return;
      o.last = key;
      if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
      const prev = g.getRenderTarget(), au = g.shadowMap.autoUpdate, ac = g.autoClear;
      g.shadowMap.autoUpdate = false; g.autoClear = false;
      g.setRenderTarget(rt); g.render(sc, c); g.setRenderTarget(prev);
      g.shadowMap.autoUpdate = au; g.autoClear = ac;
    }) as unknown as typeof o.pre;
    return o;
  }, [mat]);
  useEffect(() => () => { mat.dispose(); off.copy.dispose(); off.rt.dispose(); }, [mat, off]);
  off.res = res;
  const u = mat.uniforms, cam = st ? new THREE.Vector3(...st.cam.pos) : camera.position.clone();
  let toCam: THREE.Vector3, C: THREE.Vector3;
  if (at) {
    C = cam.sub(new THREE.Vector3(...at)).divideScalar(Math.max(r, 1e-6));
    toCam = new THREE.Vector3(...(face ?? st?.cam0.pos ?? [at[0], at[1], at[2] + 1])).sub(new THREE.Vector3(...at));
  } else {
    toCam = new THREE.Vector3(...dir).normalize().negate();
    C = toCam.clone().multiplyScalar(distForSize(size));
  }
  const W2H = holeFrame(toCam, tilt, roll).transpose();                     // rotation: inverse = transpose
  (u.uW2H.value as THREE.Matrix3).setFromMatrix4(W2H);
  (u.uC.value as THREE.Vector3).copy(C).applyMatrix4(W2H);
  (u.uBandAx.value as THREE.Vector3).set(...bandAxis).normalize();
  u.uN.value = noise;
  const set = (k: string, v: number) => { u[k].value = v; };
  set("uHole", at || size > 0.02 ? 1 : 0); set("uDisk", disk); set("uRin", inner); set("uRout", outer); set("uSpin", spin); set("uT", t); set("uHeat", heat);
  set("uDop", doppler); set("uPhoton", photon); set("uEin", einstein); set("uDens", density); set("uStars", stars); set("uBand", band); set("uRed", redden); set("uK", gain);
  set("uPx", (2 * Math.tan(((st?.cam.fov ?? 40) * D2R) / 2)) / 1920);      // one output pixel (1080x1920) as an angle
  return <mesh geometry={quad} material={off.copy} renderOrder={-40} frustumCulled={false} onBeforeRender={off.pre} />;
};
export const GargSky: React.FC<Omit<GargantuaProps, "at" | "size" | "dir">> = (p) => <Gargantua {...p} size={0} />;

// ---------------------------------------------------------------- lights
export type GargLightsProps = {
  key_?: V3; keyI?: number; keyColor?: string; hole?: V3; holeI?: number; holeColor?: string;
  fill?: number; target?: V3; shadowSize?: number; shadowRes?: number; shadows?: boolean;
};
/** one hard warm key named "key" (people read only this light) from the bright side of the disk + an orange light straight from
 *  the hole (rims on rock / metal / glass) + a whisper of fill. key_ / hole = directions TOWARD the light. */
export const GargLights: React.FC<GargLightsProps> = ({ key_ = [-0.75, 0.42, 0.35], keyI = 5, keyColor = "#ffeeda", hole = [-0.2, 0.15, -1], holeI = 4.5, holeColor = "#ff9a4a", fill = 0.1, target, shadowSize = 4, shadowRes = 4096, shadows = true }) => {
  const st = useContext(StageCtx);
  const tg = target ?? st?.cam0.look ?? [0, 0, 0];
  const L = useMemo(() => {
    const k = new THREE.DirectionalLight(); k.name = "key";
    k.shadow.mapSize.set(shadowRes, shadowRes); k.shadow.bias = -0.0003; k.shadow.normalBias = 0.02; k.shadow.camera.layers.enableAll();
    return { k, r: new THREE.DirectionalLight(), h: new THREE.HemisphereLight("#ffcaa0", "#3a2a22", 0.1) };
  }, [shadowRes]);
  const S = shadowSize, sc = L.k.shadow.camera;
  if (sc.right !== S) { sc.left = -S; sc.right = S; sc.top = S; sc.bottom = -S; sc.near = 1; sc.far = 200; sc.updateProjectionMatrix(); }
  const kd = new THREE.Vector3(...key_).normalize(), rd = new THREE.Vector3(...hole).normalize();
  L.k.color.set(keyColor); L.k.intensity = keyI; L.k.castShadow = shadows;
  L.k.position.set(tg[0] + kd.x * 90, tg[1] + kd.y * 90, tg[2] + kd.z * 90); L.k.target.position.set(...tg);
  L.r.color.set(holeColor); L.r.intensity = holeI; L.r.position.set(tg[0] + rd.x * 60, tg[1] + rd.y * 60, tg[2] + rd.z * 60); L.r.target.position.set(...tg);
  L.h.intensity = fill;
  return <><primitive object={L.k} dispose={null} /><primitive object={L.k.target} dispose={null} /><primitive object={L.r} dispose={null} /><primitive object={L.r.target} dispose={null} /><primitive object={L.h} dispose={null} /></>;
};

// ---------------------------------------------------------------- a Sun
const STAR_F = /* glsl */ `
varying vec2 vP; uniform float uI, uG; uniform vec3 uCol;
float h1(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
void main() {
  float x = length(vP), mu = sqrt(max(1.0 - x * x, 0.0)), w = fwidth(x) * 1.2;
  vec3 c = mix(uCol * vec3(1.0, 0.62, 0.34), vec3(1.0, 0.95, 0.84), pow(mu, 0.7)) * (1.6 + 3.2 * mu) * (1.0 - smoothstep(1.0 - w, 1.0 + w, x));
  float q = max(x - 1.0, 0.0), cut = 1.0 - smoothstep(0.55 * uG, uG, x);
  c += uCol * (0.75 * exp(-q * 2.6) + 0.16 * exp(-q * 0.75)) * smoothstep(1.0 - w, 1.0 + w, x) * cut;
  gl_FragColor = vec4(c * uI, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
/** `glow` = size of the soft corona in star radii */
export const FarStar: React.FC<{ at: V3; r: number; glow?: number; gain?: number; color?: string }> = ({ at, r, glow = 7, gain = 1, color = "#ffc27a" }) => {
  const st = useContext(StageCtx);
  const m = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uI: { value: 1 }, uG: { value: 7 }, uCol: { value: new THREE.Color() } },
    vertexShader: "varying vec2 vP; uniform float uG; void main(){ vP = position.xy * uG; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: STAR_F, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }), []);
  useEffect(() => () => m.dispose(), [m]);
  quad ??= new THREE.PlaneGeometry(2, 2);
  m.uniforms.uI.value = gain; m.uniforms.uG.value = glow; (m.uniforms.uCol.value as THREE.Color).set(color);
  const P = new THREE.Vector3(...at), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(...(st?.cam.pos ?? [0, 0, 10])), P, new THREE.Vector3(0, 1, 0)));
  return <mesh geometry={quad} material={m} position={P} quaternion={q} scale={r * glow} renderOrder={-30} frustumCulled={false} />;
};

/** the grade for these shots: true black, a slightly firmer contrast, warm whites left warm (no cool tint: space is not blue) */
export const HOLE2_GRADE: GradeParams = { ky: [0, 0.084, 0.234, 0.5, 0.762, 0.907, 1], sat: [1.0, 1.08, 1.04], tintS: [0, 0], tintM: [0, 0], tintH: [0, 0], vig: [0.16, 0.5] };
