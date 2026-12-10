// What If 06 - station materials (agent A): procedural canvas textures (all mip-mapped, so far away they average to a
// flat colour instead of flickering), the space environment map for metal / glass reflections (black sky above, the
// blue Earth below, the sun), and a "holes" patch that cuts round openings (windows, hatch passages) out of a hull.
import * as THREE from "three";
import { canvasTexture } from "../../engine/texcache";
import { SUN_DIR } from "./layout";

let seed = 1;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rs = (s: number) => { seed = s; };

/** off-white quilted thermal blanket (MLI): soft mottling, stitch rows, a few seams; 1 texture = 2.4 m square */
export const mliTex = (frame = 0, tone = "#e8e5dd") => {
  const t = canvasTexture(`space:mli:${tone}`, 1024, 1024, 1, frame, (g) => {
    rs(11);
    g.fillStyle = tone; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 260; i++) {          // soft puffy mottling between stitches
      const x = rnd() * 1024, y = rnd() * 1024, r = 30 + rnd() * 90, l = rnd() < 0.5;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, l ? "rgba(255,255,255,0.10)" : "rgba(90,85,75,0.07)"); gr.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    g.strokeStyle = "rgba(80,76,68,0.22)"; g.lineWidth = 2;   // stitch rows (dashed), every ~0.3 m
    g.setLineDash([7, 9]);
    for (let k = 64; k < 1024; k += 128) { g.beginPath(); g.moveTo(0, k); g.lineTo(1024, k); g.stroke(); g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 1024); g.stroke(); }
    g.setLineDash([]);
    g.strokeStyle = "rgba(60,56,50,0.35)"; g.lineWidth = 4;   // blanket seams
    g.beginPath(); g.moveTo(0, 2); g.lineTo(1024, 2); g.moveTo(2, 0); g.lineTo(2, 1024); g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.35)"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 6); g.lineTo(1024, 6); g.moveTo(6, 0); g.lineTo(6, 1024); g.stroke();
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16;
  return t;
};

/** solar cells: dark blue cells in a grid with thin silver bus lines; 1 texture = a 2.9 x 2.9 m patch of blanket */
export const cellTex = (frame = 0) => {
  const t = canvasTexture("space:cells", 1024, 1024, 1, frame, (g) => {
    rs(23);
    g.fillStyle = "#b9bcc4"; g.fillRect(0, 0, 1024, 1024);
    const n = 16, s = 1024 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const k = rnd();
      g.fillStyle = `rgb(${Math.round(14 + 10 * k)},${Math.round(30 + 14 * k)},${Math.round(70 + 26 * k)})`;
      g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
      g.fillStyle = "rgba(160,175,210,0.10)";
      for (let q = 1; q < 4; q++) g.fillRect(i * s + 2, j * s + q * (s / 4), s - 4, 1);
    }
    g.fillStyle = "#c8c3b4";                    // a wider gap between modules of cells
    g.fillRect(0, 510, 1024, 4);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16;
  return t;
};

/** crinkled gold foil (Kapton) */
export const goldTex = (frame = 0) => {
  const t = canvasTexture("space:gold", 512, 512, 1, frame, (g) => {
    rs(37);
    g.fillStyle = "#c8902e"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 380; i++) {
      const x = rnd() * 512, y = rnd() * 512, a = rnd() * Math.PI, l = 20 + rnd() * 60, w = 6 + rnd() * 18, b = rnd();
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = b < 0.5 ? `rgba(255,214,120,${0.18 + 0.2 * b})` : `rgba(110,62,12,${0.1 + 0.2 * (b - 0.5)})`;
      g.beginPath(); g.moveTo(-l / 2, 0); g.lineTo(0, -w / 2); g.lineTo(l / 2, 0); g.lineTo(0, w / 2); g.closePath(); g.fill();
      g.restore();
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16;
  return t;
};

/** brushed / panelled metal (truss, rails' standoffs, rims) */
export const panelTex = (frame = 0) => {
  const t = canvasTexture("space:panel", 512, 512, 1, frame, (g) => {
    rs(51);
    g.fillStyle = "#c9ccd1"; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1400; i++) { const y = rnd() * 512; g.fillStyle = `rgba(${rnd() < 0.5 ? "255,255,255" : "60,64,70"},0.05)`; g.fillRect(0, y, 512, 1 + rnd() * 2); }
    g.strokeStyle = "rgba(50,54,60,0.35)"; g.lineWidth = 3; g.strokeRect(2, 2, 508, 508);
    g.fillStyle = "rgba(60,64,70,0.4)";
    for (let k = 16; k < 512; k += 48) { g.beginPath(); g.arc(10, k, 3, 0, 7); g.arc(502, k, 3, 0, 7); g.fill(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16;
  return t;
};

/** the hatch number (only text in the world) */
export const numberTex = (txt: string, frame = 0) => canvasTexture(`space:num:${txt}`, 256, 256, 1, frame, (g) => {
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = "#1d2230"; g.font = "bold 180px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(txt, 128, 136);
});

// ---------------------------------------------------------------- environment map (reflections)
const envCache = new WeakMap<THREE.WebGLRenderer, THREE.Texture>();
/** PMREM of the space sky: black above, the bright blue Earth below the horizon (-20 deg), the sun */
export function spaceEnv(gl: THREE.WebGLRenderer) {
  let t = envCache.get(gl);
  if (t) return t;
  const sc = new THREE.Scene();
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uSun: { value: new THREE.Vector3(...SUN_DIR) } },
    vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader: `uniform vec3 uSun; varying vec3 vD;
      void main(){ vec3 d = normalize(vD);
        float earth = smoothstep(-0.30, -0.38, d.y);
        vec3 c = mix(vec3(0.0), vec3(0.16, 0.32, 0.62), earth) + vec3(0.25, 0.45, 0.85) * exp(-pow((d.y + 0.34) / 0.03, 2.0)) * 0.6;
        c += vec3(1.0, 0.97, 0.9) * smoothstep(0.9992, 0.9997, dot(d, uSun)) * 400.0 + vec3(1.0, 0.95, 0.85) * pow(max(dot(d, uSun), 0.0), 60.0) * 1.5;
        gl_FragColor = vec4(c, 1.0); }`,
  });
  sc.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), m));
  const pm = new THREE.PMREMGenerator(gl);
  t = pm.fromScene(sc, 0, 0.1, 100).texture;
  pm.dispose(); m.dispose();
  envCache.set(gl, t);
  return t;
}

// ---------------------------------------------------------------- holes in a hull (windows, hatch passages)
export type Hole = { c: [number, number, number]; n: [number, number, number]; r: number };
/** cut round holes (world space, along the axis n through c, radius r, within 1.6 m of c) into a standard material */
export function withHoles<M extends THREE.MeshStandardMaterial>(m: M, holes: Hole[]): M {
  const H = holes.slice(0, 4);
  const cs = H.map((h) => new THREE.Vector3(...h.c)), ns = H.map((h) => new THREE.Vector3(...h.n).normalize()), rr = H.map((h) => h.r);
  while (cs.length < 4) { cs.push(new THREE.Vector3(1e6, 1e6, 1e6)); ns.push(new THREE.Vector3(0, 0, 1)); rr.push(0); }
  m.onBeforeCompile = (s) => {
    s.uniforms.uHc = { value: cs }; s.uniforms.uHn = { value: ns }; s.uniforms.uHr = { value: rr };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vHw;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvHw = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vHw; uniform vec3 uHc[4]; uniform vec3 uHn[4]; uniform float uHr[4];")
      .replace("void main() {", `void main() {
  for (int i = 0; i < 4; i++) { vec3 q = vHw - uHc[i]; float a = dot(q, uHn[i]); if (abs(a) < 1.6 && length(q - a * uHn[i]) < uHr[i]) discard; }`);
  };
  m.customProgramCacheKey = () => `holes:${H.map((h) => h.c.join(",") + h.r).join("|")}`;
  return m;
}
