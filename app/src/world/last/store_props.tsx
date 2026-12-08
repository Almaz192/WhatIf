// What If 03 "Last Human" (agent D): the props of the store a week later (the set is store_set.tsx).
//  <FridgeRot>   the drink fridges turned food fridges, power off for a week: every glass door hangs open, the food
//                on the wire shelves is going off - mould spots and fuzz (grey-green, white), soft lettuces, spotted
//                tomatoes, bulging cartons, a dried stain on the shelves. Mild, never gross.
//  <Cans>        canned food: our own labels (pictures only, no words: tomatoes, corn, beans, peas, peaches, soup),
//                instanced from a list of matrices; canMatrix() / canStack() / canShelf() lay them out.
//  <Cart>        a wire shopping cart (no logo), optional cans inside.
//  <Motes>       dust drifting in the sun shafts behind the front glass.
//  <Spoon>       a spoon (held in the hand).
// Render-safe: geometry, textures and matrices are built once (memo) or in useMemo; all per-frame values in render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../../engine/ink";
import { memo, rng, NOISE_GLSL } from "../util";
import { STORE, V3 } from "../inv/storeLayout";

const std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const ctex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
type Parts = Record<string, THREE.BufferGeometry[]>;
const addG = (P: Parts, k: string, g: THREE.BufferGeometry) => { (P[k] ??= []).push(g.index ? g.toNonIndexed() : g); };
const mergeP = (P: Parts, keepUv = false) => {
  const out: Record<string, THREE.BufferGeometry> = {};
  for (const [k, gs] of Object.entries(P)) out[k] = mergeGeometries(gs.map((g) => { for (const a of Object.keys(g.attributes)) if (a !== "position" && a !== "normal" && !(keepUv && a === "uv")) g.deleteAttribute(a); return g; }), false)!;
  return out;
};
const bx = (P: Parts, k: string, x: [number, number], y: [number, number], z: [number, number]) => {
  const g = new THREE.BoxGeometry(Math.max(1e-3, x[1] - x[0]), Math.max(1e-3, y[1] - y[0]), Math.max(1e-3, z[1] - z[0]));
  g.translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2); addG(P, k, g);
};

// ---------------------------------------------------------------- mould (object-space spots + fuzz in the shader)
/** a food material with mould: spots of grey-green and white fuzz (amount 0..1), seeded per instance position */
function mouldy(color: string, amount: number, o: { rough?: number; key: string; vc?: boolean }) {
  return memo(`last:mould:${o.key}:${color}:${amount}`, () => {
    const m = std({ color, roughness: o.rough ?? 0.7, vertexColors: o.vc ?? false });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vMP;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vMP = position * 9.0 + instanceMatrix[3].xyz * 13.0;
          #else
            vMP = position * 9.0;
          #endif`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vMP;\n${NOISE_GLSL}`)
        .replace("#include <map_fragment>", `#include <map_fragment>
          float mA = ${amount.toFixed(2)};
          float mS = wiFbm(vMP.xy * 1.3 + vMP.z * 0.7) + 0.35 * wiNoise(vMP.zx * 2.1);
          float spot = smoothstep(0.62 - 0.5 * mA, 0.7 - 0.5 * mA, mS);
          float fuzz = 0.5 + 0.5 * wiNoise(vMP.xy * 22.0 + vMP.z * 9.0);
          float ring = smoothstep(0.0, 0.08, mS - (0.62 - 0.5 * mA)) * (1.0 - smoothstep(0.08, 0.2, mS - (0.62 - 0.5 * mA)));
          vec3 mould = mix(vec3(0.34, 0.42, 0.30), vec3(0.78, 0.80, 0.72), fuzz);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.62, ring * mA);
          diffuseColor.rgb = mix(diffuseColor.rgb, mould, spot * 0.85);
          float mR = spot;`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 1.0, mR);");
    };
    m.customProgramCacheKey = () => `last-mould-${amount.toFixed(2)}-${o.vc ? 1 : 0}`;
    return m;
  });
}

// ---------------------------------------------------------------- the fridges
const FR = STORE.fridge, FX = STORE.x1 - FR.depth, DOORW = (FR.z[1] - FR.z[0]) / FR.doors;
export const FRIDGE = { x: FX, front: FX - 0.04, z: FR.z, doorW: DOORW, shelves: [0.16, 0.56, 0.96, 1.36, 1.74], back: STORE.x1 - 0.03 };
/** angle (deg) each door hangs open; 0 = shut (hinged at its -z edge, swinging out and back toward -z, so the aisle stays clear) */
export const DOOR_OPEN = [150, 142, 156, 146, 152, 140, 148, 154];

type FoodKind = "carton" | "cup" | "cheese" | "tray" | "lettuce" | "tomato" | "jar" | "pack";
const FOOD_GEO: Record<FoodKind, () => THREE.BufferGeometry> = {
  carton: () => memo("last:food:carton", () => {     // gable-top carton, bottom at 0, 1 m unit
    const P: Parts = {};
    bx(P, "a", [-0.5, 0.5], [0, 0.78], [-0.5, 0.5]);
    const roof = new THREE.CylinderGeometry(0.71, 0.71, 1, 4, 1); roof.rotateY(Math.PI / 4); roof.rotateZ(Math.PI / 2); roof.scale(1, 0.32, 0.7); roof.translate(0, 0.78, 0); addG(P, "a", roof);
    bx(P, "a", [-0.5, 0.5], [0.95, 1.0], [-0.04, 0.04]);
    return mergeP(P).a;
  }),
  cup: () => memo("last:food:cup", () => { const g = new THREE.CylinderGeometry(0.5, 0.4, 1, 16); g.translate(0, 0.5, 0); return g; }),
  cheese: () => memo("last:food:cheese", () => { const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2); g.translate(0, 0.5, 0); return g; }),
  tray: () => memo("last:food:tray", () => {
    const P: Parts = {};
    bx(P, "a", [-0.5, 0.5], [0, 0.25], [-0.5, 0.5]);
    const mound = new THREE.SphereGeometry(0.45, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); mound.scale(1, 0.55, 1); mound.translate(0, 0.25, 0); addG(P, "a", mound);
    return mergeP(P).a;
  }),
  lettuce: () => memo("last:food:lettuce", () => {
    const g = new THREE.IcosahedronGeometry(0.5, 3), p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.16 * Math.sin(x * 17 + z * 11) * Math.cos(y * 13); p.setXYZ(i, x * n, y * n * 0.72 + 0.36, z * n); }
    g.computeVertexNormals(); return g;
  }),
  tomato: () => memo("last:food:tomato", () => { const g = new THREE.SphereGeometry(0.5, 16, 12); g.scale(1, 0.82, 1); g.translate(0, 0.41, 0); return g; }),
  jar: () => memo("last:food:jar", () => {
    const pr: [number, number][] = [[0.001, 0], [0.48, 0], [0.5, 0.05], [0.5, 0.82], [0.4, 0.88], [0.4, 1.0], [0.001, 1.0]];
    const g = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), 18); return g;
  }),
  pack: () => memo("last:food:pack", () => {
    const g = new THREE.BoxGeometry(1, 1, 1, 3, 2, 3), p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), b = 1 + 0.25 * (1 - 4 * x * x) * (1 - 4 * z * z) * (y > 0 ? 1 : 0.3); p.setXYZ(i, x, (y + 0.5) * b, z); }
    g.computeVertexNormals(); return g;
  }),
};
const FOOD: Record<FoodKind, { size: V3; cols: string[]; mould: number; rough: number }> = {
  carton: { size: [0.07, 0.2, 0.07], cols: ["#eef0ec", "#e9e4d6", "#dde6ee"], mould: 0.15, rough: 0.6 },
  cup: { size: [0.07, 0.07, 0.07], cols: ["#f1eee6", "#f3e3e8", "#e8efe0"], mould: 0.35, rough: 0.5 },
  cheese: { size: [0.12, 0.05, 0.08], cols: ["#e8c25a", "#f0d07a", "#e0b048"], mould: 0.7, rough: 0.75 },
  tray: { size: [0.2, 0.06, 0.14], cols: ["#c9a69a", "#d6b0a0", "#bfa290"], mould: 0.75, rough: 0.6 },
  lettuce: { size: [0.16, 0.13, 0.16], cols: ["#6f8a3a", "#7a8a40", "#5e7a34"], mould: 0.55, rough: 0.8 },
  tomato: { size: [0.07, 0.065, 0.07], cols: ["#b83a26", "#a8402a", "#c04a2a"], mould: 0.5, rough: 0.45 },
  jar: { size: [0.08, 0.12, 0.08], cols: ["#e7d6a8", "#d2c08c"], mould: 0.25, rough: 0.3 },
  pack: { size: [0.16, 0.05, 0.11], cols: ["#e6e2d8", "#ded8cc"], mould: 0.45, rough: 0.55 },
};
type FoodInst = { kind: FoodKind; m: THREE.Matrix4; c: THREE.Color };
function fridgeFood(): FoodInst[] {
  return memo("last:fridge:food", () => {
    const out: FoodInst[] = [], r = rng(23), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
    const kindsAt = (yi: number): FoodKind[] => (yi === 0 ? ["lettuce", "tomato", "lettuce", "pack"] : yi === 1 ? ["tray", "tray", "pack", "cheese"] : yi === 2 ? ["cheese", "cup", "jar", "pack"] : yi === 3 ? ["cup", "cup", "carton", "jar"] : ["carton", "carton", "cup"]);
    FRIDGE.shelves.forEach((y, yi) => {
      let z = FR.z[0] + 0.05;
      while (z < FR.z[1] - 0.08) {
        const kind = kindsAt(yi)[Math.floor(r() * kindsAt(yi).length)], F = FOOD[kind], s = 0.85 + r() * 0.3;
        const w = F.size[2] * s, n = 1 + Math.floor(r() * 3);
        for (let k = 0; k < n; k++) {
          const x = FRIDGE.back - 0.06 - F.size[0] * s * 0.5 - k * (F.size[0] * s + 0.015);
          if (x < FX + 0.05) break;
          const tip = kind === "carton" && r() < 0.15 ? 1.45 : 0;     // a carton fallen over
          e.set(tip ? 0 : (r() - 0.5) * 0.06, (r() - 0.5) * 0.6, tip ? tip : (r() - 0.5) * 0.05, "YXZ");
          const sy = kind === "lettuce" ? 0.75 + r() * 0.2 : 1;      // soft lettuces sag
          const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y + 0.002 + (tip ? F.size[0] * s * 0.5 : 0), z + w / 2), q.setFromEuler(e), new THREE.Vector3(F.size[0] * s, F.size[1] * s * sy, w));
          out.push({ kind, m, c: c.set(F.cols[Math.floor(r() * F.cols.length)]).clone() });
        }
        z += w + 0.02 + r() * 0.05;
        if (r() < 0.12) z += 0.12;                                   // a gap
      }
    });
    return out;
  });
}
/** a dried stain on a wire shelf and a puddle on the floor in front (instanced flat decals) */
const stainMat = () => memo("last:stain", () => std({ color: "#5a4a32", roughness: 0.3, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));

const PULL_KINDS: FoodKind[] = ["cheese", "tomato", "tray", "tomato", "cheese", "pack", "tomato", "cup"];
/** `clear`: [x0, x1, z0, z1] - no food in this box (a camera inside the fridge).
 *  `pull`: [z0, z1, y0, y1, dx] - on the shelves y0..y1 between z0..z1 the low food is moved dx toward the front and the
 *  tall food (cartons, jars, lettuces) is taken out: a camera at the back of the bay looks out over it. */
export const FridgeRot: React.FC<{ doors?: number[]; clear?: [number, number, number, number]; pull?: [number, number, number, number, number] }> = ({ doors = DOOR_OPEN, clear, pull }) => {
  const all = fridgeFood();
  const fkey = JSON.stringify([clear ?? 0, pull ?? 0]);
  const food = useMemo(() => {
    const p = new THREE.Vector3(), q = new THREE.Quaternion();
    let out = all, n = 0;
    if (pull) out = out.flatMap((it) => {
      p.setFromMatrixPosition(it.m);
      if (!(p.z > pull[0] && p.z < pull[1] && p.y > pull[2] && p.y < pull[3])) return [it];
      if (it.kind === "carton" || it.kind === "jar" || it.kind === "lettuce") return [];
      // the low food at the front, swapped for the kinds whose mould reads best (cheese, trays, tomatoes)
      const kind = PULL_KINDS[n++ % PULL_KINDS.length], F = FOOD[kind];
      q.setFromRotationMatrix(it.m);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(p.x + pull[4], p.y, p.z), q, new THREE.Vector3(F.size[0], F.size[1], F.size[2]));
      return [{ kind, m, c: new THREE.Color(F.cols[n % F.cols.length]) }];
    });
    if (clear) out = out.filter((it) => { p.setFromMatrixPosition(it.m); return !(p.x > clear[0] && p.x < clear[1] && p.z > clear[2] && p.z < clear[3]); });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, fkey]);
  const meshes = useMemo(() => {
    const out: THREE.Object3D[] = [];
    for (const kind of Object.keys(FOOD_GEO) as FoodKind[]) {
      const list = food.filter((f) => f.kind === kind);
      if (!list.length) continue;
      const im = new THREE.InstancedMesh(FOOD_GEO[kind](), mouldy("#ffffff", FOOD[kind].mould, { rough: FOOD[kind].rough, key: kind }), list.length);
      list.forEach((f, i) => { im.setMatrixAt(i, f.m); im.setColorAt(i, f.c); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; im.layers.set(NOINK);
      out.push(im);
    }
    return out;
  }, [food]);
  const doorParts = useMemo(() => memo("last:fridge:door", () => {
    const P: Parts = {}, h0 = 0.16, h1 = 2.1, w = DOORW - 0.02;
    bx(P, "frame", [-0.025, 0.0], [h0, h0 + 0.05], [0, w]); bx(P, "frame", [-0.025, 0.0], [h1 - 0.05, h1], [0, w]);
    bx(P, "frame", [-0.025, 0.0], [h0, h1], [0, 0.04]); bx(P, "frame", [-0.025, 0.0], [h0, h1], [w - 0.04, w]);
    bx(P, "handle", [-0.06, -0.03], [0.9, 1.6], [w - 0.09, w - 0.06]);
    bx(P, "glass", [-0.016, -0.009], [h0 + 0.05, h1 - 0.05], [0.04, w - 0.04]);
    return mergeP(P);
  }), []);
  const mats = useMemo(() => ({
    frame: std({ color: "#2b2f33", roughness: 0.35, metalness: 0.7 }),
    handle: std({ color: "#9aa0a6", roughness: 0.3, metalness: 0.85 }),
    glass: std({ color: "#c9dde6", roughness: 0.04, transparent: true, opacity: 0.16, depthWrite: false, envMapIntensity: 1.4, side: THREE.DoubleSide }),
  }), []);
  return (
    <group>
      {meshes.map((o, i) => <primitive key={i} object={o} dispose={null} />)}
      {doors.map((a, i) => (
        <group key={i} position={[FRIDGE.front - 0.002, 0, FR.z[0] + i * DOORW + 0.01]} rotation={[0, (-a * Math.PI) / 180, 0]}>
          {Object.entries(doorParts).map(([k, g]) => <mesh key={k} geometry={g} material={(mats as Record<string, THREE.Material>)[k]} castShadow={k !== "glass"} receiveShadow layers={NOINK} renderOrder={k === "glass" ? 5 : 0} />)}
        </group>
      ))}
      {/* stains: under the trays on the 2nd shelf and a dried puddle in front of the fridges */}
      {[[-0.4, 0.562], [1.3, 0.562], [2.2, 0.162]].map(([z, y], i) => (
        <mesh key={`s${i}`} material={stainMat()} position={[FX + 0.3, y + 0.004, z]} rotation={[-Math.PI / 2, 0, 0.4 * i]} layers={NOINK} renderOrder={3}><circleGeometry args={[0.16 + 0.05 * i, 18]} /></mesh>
      ))}
      <mesh material={stainMat()} position={[FX - 0.35, 0.003, 0.6]} rotation={[-Math.PI / 2, 0, 0.3]} scale={[1, 0.55, 1]} layers={NOINK} renderOrder={3}><circleGeometry args={[0.42, 24]} /></mesh>
    </group>
  );
};

// ---------------------------------------------------------------- cans
const LABELS = 6;
/** can labels, one 256 x 256 cell each (wrapping the can): tomatoes, corn, beans, peas, peaches, soup - pictures only */
export function canAtlas(): THREE.Texture {
  return memo("last:can:atlas", () => {
    const S = 256, c = canvas(S * LABELS, S), g = c.getContext("2d")!, r = rng(5);
    const BG = ["#b8342a", "#e8b830", "#7a3e22", "#3f7a36", "#e88a3a", "#efe2c4"], BAND = ["#f4ead2", "#2f6a3a", "#f2d26a", "#f4ead2", "#3a5a8a", "#a8342a"];
    for (let i = 0; i < LABELS; i++) {
      const x0 = i * S;
      g.fillStyle = BG[i]; g.fillRect(x0, 0, S, S);
      g.fillStyle = BAND[i]; g.fillRect(x0, 18, S, 22); g.fillRect(x0, S - 40, S, 22);
      g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(x0, 40, S, 3); g.fillRect(x0, S - 43, S, 3);
      const cx = x0 + S / 2, cy = S / 2;
      g.fillStyle = "#fbf4e2"; g.beginPath(); g.ellipse(cx, cy, 70, 58, 0, 0, Math.PI * 2); g.fill();
      if (i === 0) { for (const [dx, dy, rr] of [[-18, 6, 30], [22, 10, 26], [0, -14, 22]]) { g.fillStyle = "#d8402e"; g.beginPath(); g.arc(cx + dx, cy + dy, rr, 0, Math.PI * 2); g.fill(); g.fillStyle = "#3f8a36"; g.fillRect(cx + dx - 6, cy + dy - rr - 4, 12, 6); } }
      if (i === 1) { g.fillStyle = "#3f8a36"; g.beginPath(); g.ellipse(cx - 24, cy + 6, 16, 44, -0.5, 0, Math.PI * 2); g.fill(); g.fillStyle = "#f2c43a"; g.beginPath(); g.ellipse(cx + 6, cy, 22, 46, 0.3, 0, Math.PI * 2); g.fill(); for (let k = 0; k < 30; k++) { g.fillStyle = "#e0a82a"; g.fillRect(cx - 10 + (k % 3) * 9 + (k > 14 ? 6 : 0), cy - 38 + Math.floor(k / 3) * 8, 6, 6); } }
      if (i === 2) for (let k = 0; k < 16; k++) { g.fillStyle = k % 2 ? "#8a3a1e" : "#a8502a"; g.beginPath(); g.ellipse(cx - 40 + r() * 80, cy - 30 + r() * 60, 11, 7, r() * 3, 0, Math.PI * 2); g.fill(); }
      if (i === 3) { g.fillStyle = "#4f9a3e"; g.beginPath(); g.ellipse(cx, cy, 52, 18, -0.3, 0, Math.PI * 2); g.fill(); for (let k = 0; k < 5; k++) { g.fillStyle = "#7ac04e"; g.beginPath(); g.arc(cx - 34 + k * 17, cy + 6 - k * 4, 8, 0, Math.PI * 2); g.fill(); } }
      if (i === 4) for (let k = 0; k < 4; k++) { g.fillStyle = "#f2a24a"; g.beginPath(); g.ellipse(cx - 30 + k * 20, cy + 4 - (k % 2) * 10, 14, 30, 0.6, 0, Math.PI * 2); g.fill(); g.fillStyle = "#e07a2a"; g.beginPath(); g.ellipse(cx - 30 + k * 20, cy + 14 - (k % 2) * 10, 10, 14, 0.6, 0, Math.PI * 2); g.fill(); }
      if (i === 5) { g.fillStyle = "#ffffff"; g.beginPath(); g.ellipse(cx, cy + 10, 52, 30, 0, 0, Math.PI); g.fill(); g.fillStyle = "#d86a3a"; g.beginPath(); g.ellipse(cx, cy + 8, 48, 12, 0, 0, Math.PI * 2); g.fill(); g.strokeStyle = "#b0aaa0"; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy + 10, 52, 30, 0, 0, Math.PI); g.stroke(); }
      // the label seam and a small blank price spot
      g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(x0, 0, 2, S); g.fillStyle = "#ffffff"; g.fillRect(x0 + 196, 52, 30, 16);
    }
    return ctex(c);
  });
}
/** can: 1 = 7.5 cm across x 11 cm tall, bottom at 0. label (u around, v up) + metal ends with rims */
const canParts = () => memo("last:can:parts", () => {
  const H = 0.11, R = 0.0375;
  const body = new THREE.CylinderGeometry(R, R, H - 0.012, 22, 1, true); body.translate(0, H / 2, 0);
  const P: Parts = {};
  for (const y of [0.004, H - 0.004]) {
    const rim = new THREE.TorusGeometry(R - 0.001, 0.0035, 6, 24); rim.rotateX(Math.PI / 2); rim.translate(0, y, 0); addG(P, "metal", rim);
    const lid = new THREE.CircleGeometry(R - 0.003, 22); lid.rotateX(y > 0.05 ? -Math.PI / 2 : Math.PI / 2); lid.translate(0, y > 0.05 ? H - 0.006 : 0.002, 0); addG(P, "metal", lid);
  }
  const ring = new THREE.TorusGeometry(0.009, 0.0016, 5, 12); ring.rotateX(Math.PI / 2); ring.translate(0.012, H - 0.004, 0); addG(P, "metal", ring);
  return { label: body, metal: mergeP(P).metal };
});
function labelMat() {
  return memo("last:can:labelMat", () => {
    const m = std({ map: canAtlas(), roughness: 0.45, metalness: 0.05 });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute float aLab;")
        .replace("#include <uv_vertex>", `#include <uv_vertex>\n vMapUv = vec2((aLab + vMapUv.x) / ${LABELS.toFixed(1)}, vMapUv.y);`);
    };
    m.customProgramCacheKey = () => "last-can-label";
    return m;
  });
}
const canMetal = () => memo("last:can:metal", () => std({ color: "#c9cbcc", roughness: 0.3, metalness: 0.9, envMapIntensity: 1.1 }));
/** a can's matrix: base centre, yaw / tilt (rad), scale */
export const canMatrix = (p: V3, yaw = 0, tilt: [number, number] = [0, 0], s = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt[0], yaw, tilt[1], "YXZ")), new THREE.Vector3(s, s, s));
export type CanItem = { m: THREE.Matrix4; label: number };
/** a stack: rows x cols in the bottom layer, `layers` high (each layer one smaller = a pyramid if pyramid) */
export function canStack(base: V3, yaw: number, rows: number, cols: number, layers: number, seed = 1, pyramid = false): CanItem[] {
  const r = rng(seed), out: CanItem[] = [], D = 0.077, H = 0.111, ca = Math.cos(yaw), sa = Math.sin(yaw), lab = Math.floor(r() * LABELS);
  for (let l = 0; l < layers; l++) {
    const nr = pyramid ? rows - l : rows, nc = pyramid ? cols - l : cols;
    if (nr < 1 || nc < 1) break;
    for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) {
      const lx = (j - (nc - 1) / 2) * D, lz = (i - (nr - 1) / 2) * D;
      out.push({ m: canMatrix([base[0] + lx * ca + lz * sa, base[1] + l * H, base[2] - lx * sa + lz * ca], yaw + r() * 6.28), label: (lab + (r() < 0.25 ? 1 : 0)) % LABELS });
    }
  }
  return out;
}
/** a shelf run of cans along an axis: from a0 to a1 at depth rows, facing `face` */
export function canShelf(axis: "x" | "z", a0: number, a1: number, c: number, face: 1 | -1, y: number, depth: number, seed: number, gaps = 0.1): CanItem[] {
  const r = rng(seed), out: CanItem[] = [], D = 0.078;
  let a = a0 + 0.04, lab = Math.floor(r() * LABELS);
  while (a < a1 - 0.04) {
    if (r() < 0.12) lab = Math.floor(r() * LABELS);
    const rowsDeep = Math.max(1, Math.floor(depth / D));
    for (let k = 0; k < rowsDeep; k++) {
      if (k === 0 && r() < gaps) continue;
      const d = c + face * (depth - D / 2 - k * D);
      const tall = r() < 0.35 ? 2 : 1;
      for (let h = 0; h < tall; h++) out.push({ m: canMatrix(axis === "x" ? [a, y + h * 0.111, d] : [d, y + h * 0.111, a], r() * 6.28), label: lab });
    }
    a += D;
  }
  return out;
}
export const Cans: React.FC<{ items: CanItem[]; shadows?: boolean }> = ({ items, shadows = true }) => {
  const meshes = useMemo(() => {
    const parts = canParts(), n = Math.max(1, items.length);
    const lg = parts.label.clone(), labs = new Float32Array(n);
    items.forEach((it, i) => { labs[i] = it.label; });
    lg.setAttribute("aLab", new THREE.InstancedBufferAttribute(labs, 1));
    const a = new THREE.InstancedMesh(lg, labelMat(), n), b = new THREE.InstancedMesh(parts.metal, canMetal(), n);
    for (const im of [a, b]) {
      items.forEach((it, i) => im.setMatrixAt(i, it.m));
      im.count = items.length; im.instanceMatrix.needsUpdate = true;
      im.castShadow = shadows; im.receiveShadow = true; im.frustumCulled = false; im.layers.set(NOINK);
    }
    return [a, b];
  }, [items, shadows]);
  return <>{meshes.map((m, i) => <primitive key={i} object={m} dispose={null} />)}</>;
};

// ---------------------------------------------------------------- the cart
/** cart size: basket 0.55 wide x 0.85 long, rim at 0.98; the handle at the -z end (local), nose toward +z */
export const CART = { w: 0.55, l: 0.85, rim: 0.98, floor: 0.5, handleZ: -0.52, handleY: 1.02 };
const cartParts = () => memo("last:cart", () => {
  const P: Parts = {}, W = CART.w / 2, z0 = -CART.l / 2, z1 = CART.l / 2, y0 = CART.floor, y1 = CART.rim;
  const rod = (a: V3, b: V3, r = 0.0035, k = "wire") => {
    const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = v.length();
    const g = new THREE.CylinderGeometry(r, r, L, 5); g.translate(0, L / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize())); g.translate(...a); addG(P, k, g);
  };
  const taper = (z: number) => 1 - 0.14 * ((z1 - z) / (z1 - z0));        // the basket narrows toward the nose... (front lower)
  const yb = (z: number) => y0 + 0.06 * ((z - z0) / (z1 - z0));
  // floor grid, side and end walls
  for (let x = -W; x <= W + 1e-6; x += CART.w / 10) rod([x * taper(z0), yb(z0), z0], [x * taper(z1), yb(z1), z1]);
  for (let z = z0; z <= z1 + 1e-6; z += CART.l / 14) {
    rod([-W * taper(z), yb(z), z], [W * taper(z), yb(z), z]);
    for (const s of [-1, 1]) rod([s * W * taper(z), yb(z), z], [s * (W + 0.02) * taper(z), y1, z]);
  }
  for (let y = yb(z0); y <= y1; y += 0.06) for (const s of [-1, 1]) rod([s * W * taper(z0), y, z0], [s * W * taper(z1), Math.min(y1, y + 0.06), z1]);
  for (let x = -W; x <= W + 1e-6; x += CART.w / 10) { rod([x, yb(z0), z0], [x * 1.04, y1, z0]); rod([x * taper(z1), yb(z1), z1], [x * taper(z1) * 1.04, y1, z1]); }
  // rim (thicker), chassis, legs, handle
  const rimPts: V3[] = [[-(W + 0.02), y1, z0], [W + 0.02, y1, z0], [(W + 0.02) * taper(z1), y1, z1], [-(W + 0.02) * taper(z1), y1, z1]];
  rimPts.forEach((p, i) => rod(p, rimPts[(i + 1) % 4], 0.007, "frame"));
  for (const s of [-1, 1]) {
    rod([s * 0.2, 0.12, z0 - 0.06], [s * 0.2, 0.12, z1], 0.01, "frame");
    rod([s * 0.2, 0.12, z0 - 0.06], [s * 0.24, y1, z0 - 0.1], 0.011, "frame");
    rod([s * 0.2, 0.12, z1], [s * 0.16, yb(z1), z1 - 0.05], 0.009, "frame");
    rod([s * 0.24, y1, z0 - 0.1], [s * 0.25, CART.handleY, CART.handleZ], 0.011, "frame");
  }
  const h = new THREE.CylinderGeometry(0.017, 0.017, 0.56, 12); h.rotateZ(Math.PI / 2); h.translate(0, CART.handleY, CART.handleZ); addG(P, "handle", h);
  // casters
  for (const [x, z] of [[-0.2, z0 - 0.04], [0.2, z0 - 0.04], [-0.2, z1 - 0.02], [0.2, z1 - 0.02]]) {
    const w = new THREE.CylinderGeometry(0.05, 0.05, 0.03, 14); w.rotateZ(Math.PI / 2); w.translate(x, 0.05, z); addG(P, "wheel", w);
    bx(P, "frame", [x - 0.022, x + 0.022], [0.06, 0.12], [z - 0.02, z + 0.02]);
  }
  bx(P, "frame", [-0.22, 0.22], [0.11, 0.13], [z0 - 0.06, z1]);
  return mergeP(P);
});
export const Cart: React.FC<{ position: V3; yaw?: number; cans?: CanItem[] }> = ({ position, yaw = 0, cans }) => {
  const parts = cartParts();
  const mats = useMemo(() => ({
    wire: std({ color: "#b9bdc0", roughness: 0.3, metalness: 0.85, envMapIntensity: 1.1 }),
    frame: std({ color: "#a9adb0", roughness: 0.3, metalness: 0.85, envMapIntensity: 1.1 }),
    handle: std({ color: "#2f8a83", roughness: 0.5 }),
    wheel: std({ color: "#2a2a2c", roughness: 0.8 }),
  }) as Record<string, THREE.Material>, []);
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      {Object.entries(parts).map(([k, g]) => <mesh key={k} geometry={g} material={mats[k]} castShadow receiveShadow layers={NOINK} />)}
      {cans ? <Cans items={cans} /> : null}
    </group>
  );
};
/** cans heaped in the cart basket (cart-local), n of them */
export function cartLoad(n: number, seed = 3): CanItem[] {
  const r = rng(seed), out: CanItem[] = [];
  for (let i = 0; i < n; i++) {
    const layer = Math.floor(i / 40), k = i % 40, row = Math.floor(k / 6), col = k % 6;
    const x = (col - 2.5) * 0.082 + (r() - 0.5) * 0.02, z = (row - 3) * 0.1 + (r() - 0.5) * 0.03, lie = layer > 0 && r() < 0.5;
    const y = CART.floor + 0.03 + 0.06 * ((z + CART.l / 2) / CART.l) + layer * 0.1 + (lie ? 0.035 : 0);
    out.push({ m: canMatrix([x, y, z], r() * 6.28, lie ? [Math.PI / 2, r() * 0.4] : [(r() - 0.5) * 0.15, (r() - 0.5) * 0.15]), label: Math.floor(r() * LABELS) });
  }
  return out;
}

// ---------------------------------------------------------------- spoon, dust motes
const spoonGeo = () => memo("last:spoon", () => {
  const P: Parts = {};
  const bowl = new THREE.SphereGeometry(0.02, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2); bowl.scale(0.8, 0.35, 1.2); bowl.translate(0, 0, 0.13); addG(P, "a", bowl);
  const h = new THREE.BoxGeometry(0.008, 0.003, 0.12); h.translate(0, 0.004, 0.05); addG(P, "a", h);
  return mergeP(P).a;
});
export const Spoon: React.FC<{ m: THREE.Matrix4 }> = ({ m }) => {
  const mat = useMemo(() => std({ color: "#d0d2d4", roughness: 0.25, metalness: 0.9 }), []);
  return <mesh geometry={spoonGeo()} material={mat} matrixAutoUpdate={false} matrix={m} layers={NOINK} castShadow />;
};
/** dust in the sun: tiny bright specks drifting inside a box (only where the sun shafts are) */
export const Motes: React.FC<{ box: [V3, V3]; t: number; n?: number; seed?: number; size?: number }> = ({ box, t, n = 260, seed = 4, size = 0.0028 }) => {
  const base = useMemo(() => { const r = rng(seed); return Array.from({ length: n }, () => [r(), r(), r(), r() * 6.28, 0.5 + r()]); }, [n, seed]);
  const im = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color("#fff4dc").multiplyScalar(1.6), transparent: true, opacity: 0.55, depthWrite: false }), n);
    m.frustumCulled = false; m.layers.set(NOINK); m.renderOrder = 7;
    return m;
  }, [n]);
  const [a, b] = box, m4 = new THREE.Matrix4(), v = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Quaternion();
  base.forEach(([u, w, z, ph, sp], i) => {
    const y = ((w + t * 0.012 * sp + 0.03 * Math.sin(t * 0.7 + ph)) % 1 + 1) % 1;
    v.set(a[0] + (b[0] - a[0]) * ((u + 0.02 * Math.sin(t * 0.5 * sp + ph)) % 1), a[1] + (b[1] - a[1]) * y, a[2] + (b[2] - a[2]) * ((z + 0.015 * Math.cos(t * 0.4 + ph)) % 1));
    im.setMatrixAt(i, m4.compose(v, q, s.setScalar(size * (0.6 + 0.8 * ((ph * 7) % 1)))));
  });
  im.instanceMatrix.needsUpdate = true;
  return <primitive object={im} dispose={null} />;
};
