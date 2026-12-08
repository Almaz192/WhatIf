// What If 03 "Last Human": the roof of his house (agent B) - the stage of s4b (dusk, before) and s8 (solar panels).
// HOME_BUILDING roof: membrane at y = ROOF.y, parapet to ROOF.y + 1.05, walkable x [10.28, 27.72], z [10.28, 29.72].
// Built: the roof-access stair house (door to the west), two condenser units, vent pipes, an old TV antenna mast, a
// satellite dish (no logos). Option `solar`: two rows of six panels on aluminium racks tilted to the south (+z), a
// junction box, and the black cable he runs along the roof to the west parapet and down the facade to his window
// (HOME_WINDOW, one floor below). Option `tools`: the panel boxes, a cable reel and the case of the drill.
// Everything NOINK, built once per page (memo); the panel glass is a small shader (cells, busbars, frame).
import React, { useMemo } from "react";
import * as THREE from "three";
import { HOME_BUILDING, HOME_WINDOW } from "./cityLayout";
import { memo, mesh, V3 } from "../util";

export const ROOF = {
  y: HOME_BUILDING.roofY,
  top: HOME_BUILDING.roofY + HOME_BUILDING.parapet,
  x0: HOME_BUILDING.x0 + 0.28, x1: HOME_BUILDING.x1 - 0.28, z0: HOME_BUILDING.z0 + 0.28, z1: HOME_BUILDING.z1 - 0.28,
  stair: { x0: 23.6, x1: HOME_BUILDING.x1 - 0.28, z0: HOME_BUILDING.z0 + 0.28, z1: 13.9, h: 2.7 },
};
/** solar panel layout: rows along x facing south; each panel 1.0 wide (x) and 1.7 long up the slope */
export const PANELS = (() => {
  const out: { c: V3; row: number; col: number }[] = [], tilt = 25 * Math.PI / 180;
  const rows = [24.2, 27.4];                     // z of the low (south) edge of each row
  rows.forEach((zLow, row) => {
    for (let col = 0; col < 6; col++) {
      const x = 12.9 + col * 1.04 + 0.5;
      const yLow = ROOF.y + 0.42, L = 1.7;
      out.push({ c: [x, yLow + (L / 2) * Math.sin(tilt), zLow - (L / 2) * Math.cos(tilt)], row, col });
    }
  });
  return { list: out, tilt, L: 1.7, W: 1.0, rows };
})();
/** where he kneels to work (facing east, at the west end of the front row) and the junction box on its post there
 *  (box centre; its west face, where he drills, at x = box[0] - 0.06) */
export const SOLAR_WORK = { kneel: [12.12, ROOF.y, 23.75] as V3, box: [12.8, ROOF.y + 0.56, 23.75] as V3 };

const std = (c: string, r = 0.85, m = 0, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...extra });
const box = (w: number, h: number, d: number, x: number, y: number, z: number) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const cyl = (r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 12) => { const g = new THREE.CylinderGeometry(r0, r1, h, seg); g.translate(x, y + h / 2, z); return g; };
const mergeG = (gs: THREE.BufferGeometry[]) => {
  const pos: number[] = [], nrm: number[] = [];
  for (const g0 of gs) { const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...(g.attributes.position.array as Float32Array)); nrm.push(...(g.attributes.normal.array as Float32Array)); }
  const o = new THREE.BufferGeometry();
  o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3));
  o.computeBoundingSphere(); return o;
};

const roofParts = () => memo("last-roof-parts", () => {
  const Y = ROOF.y, S = ROOF.stair;
  const plaster: THREE.BufferGeometry[] = [], metal: THREE.BufferGeometry[] = [], dark: THREE.BufferGeometry[] = [], grey: THREE.BufferGeometry[] = [];
  // stair house: body, coping, door (west face), step, a dead lamp over the door, a vent on top
  plaster.push(box(S.x1 - S.x0, S.h, S.z1 - S.z0, (S.x0 + S.x1) / 2, Y + S.h / 2, (S.z0 + S.z1) / 2));
  grey.push(box(S.x1 - S.x0 + 0.12, 0.1, S.z1 - S.z0 + 0.12, (S.x0 + S.x1) / 2, Y + S.h + 0.05, (S.z0 + S.z1) / 2));
  dark.push(box(0.05, 2.02, 0.92, S.x0 - 0.02, Y + 1.01 + 0.12, 12.1));
  metal.push(box(0.06, 0.04, 0.1, S.x0 - 0.07, Y + 1.1, 12.5));                       // handle
  grey.push(box(0.5, 0.12, 1.2, S.x0 - 0.25, Y + 0.06, 12.1));                         // step
  metal.push(box(0.14, 0.16, 0.22, S.x0 - 0.08, Y + 2.35, 12.1));                      // lamp over the door
  metal.push(cyl(0.18, 0.18, 0.45, S.x0 + 1.2, Y + S.h, 12.1, 14), cyl(0.24, 0.24, 0.05, S.x0 + 1.2, Y + S.h + 0.45, 12.1, 14));
  // condenser units on the north side
  for (const x of [15.2, 16.4]) {
    grey.push(box(0.95, 0.72, 0.62, x, Y + 0.36 + 0.08, 11.0));
    dark.push(cyl(0.3, 0.3, 0.02, x, Y + 0.8, 11.0, 18));
    metal.push(box(0.08, 0.08, 0.6, x - 0.4, Y + 0.04, 11.0), box(0.08, 0.08, 0.6, x + 0.4, Y + 0.04, 11.0));
  }
  // vent pipes with caps
  for (const [x, z, h] of [[19.5, 15.0, 0.7], [20.1, 15.2, 0.5], [14.0, 19.0, 0.6]] as [number, number, number][]) {
    grey.push(cyl(0.07, 0.07, h, x, Y, z, 10)); grey.push(cyl(0.11, 0.11, 0.04, x, Y + h, z, 10));
  }
  // TV antenna mast (north-east corner, against the sky) with yagi booms
  const ax = 26.6, az = 16.2;
  metal.push(cyl(0.025, 0.03, 3.6, ax, Y, az, 8));
  for (const [y, L] of [[3.3, 1.5], [2.7, 1.2]] as [number, number][]) {
    const g = new THREE.CylinderGeometry(0.012, 0.012, L, 6); g.rotateX(Math.PI / 2); g.translate(ax, Y + y, az); metal.push(g);
    for (let k = 0; k < 6; k++) { const e = new THREE.CylinderGeometry(0.006, 0.006, 0.55 - k * 0.05, 5); e.rotateZ(Math.PI / 2); e.translate(ax, Y + y, az - L / 2 + 0.1 + k * (L - 0.2) / 5); metal.push(e); }
  }
  // guy wires as thin cylinders
  for (const [dx, dz] of [[0.9, 0.9], [-0.9, 0.9], [0.0, -1.2]] as [number, number][]) {
    const a = new THREE.Vector3(ax, Y + 2.4, az), b = new THREE.Vector3(ax + dx, Y + 0.02, az + dz);
    const L = a.distanceTo(b), g = new THREE.CylinderGeometry(0.004, 0.004, L, 4);
    g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())); g.translate(a.x, a.y, a.z);
    metal.push(g);
  }
  // satellite dish on the stair house's south wall
  const dish = new THREE.SphereGeometry(0.42, 18, 8, 0, Math.PI * 2, 0, 0.55); dish.rotateX(-Math.PI / 2 - 0.5); dish.rotateY(-0.5); dish.translate(25.0, Y + 1.9, S.z1 + 0.42);
  grey.push(dish); metal.push(box(0.04, 0.04, 0.45, 25.0, Y + 1.75, S.z1 + 0.22), box(0.05, 0.05, 0.5, 25.15, Y + 1.95, S.z1 + 0.6));
  return { plaster: mergeG(plaster), metal: mergeG(metal), dark: mergeG(dark), grey: mergeG(grey) };
});

// ---------------------------------------------------------------- solar
const panelMat = () => {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0.2, envMapIntensity: 1.2 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vPU;").replace("#include <uv_vertex>", "#include <uv_vertex>\nvPU = uv;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vPU;")
      .replace("#include <map_fragment>", `
        vec2 q = vPU * vec2(6.0, 10.0);
        vec2 cf = abs(fract(q) - 0.5);
        float gap = step(0.47, max(cf.x, cf.y));
        float bus = step(abs(fract(q.x * 3.0) - 0.5), 0.02) * (1.0 - gap);
        float edge = step(min(min(vPU.x, 1.0 - vPU.x) * 1.0, min(vPU.y, 1.0 - vPU.y) * 1.7), 0.02);
        vec3 cell = vec3(0.025, 0.035, 0.07);
        diffuseColor.rgb = edge > 0.5 ? vec3(0.62, 0.64, 0.66) : mix(cell, vec3(0.5, 0.52, 0.55), max(gap * 0.7, bus * 0.6));
        float pRough = edge > 0.5 ? 0.4 : 0.08;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = pRough;");
  };
  m.customProgramCacheKey = () => "last-panel-v1";
  return m;
};
const solarParts = () => memo("last-solar", () => {
  const { list, tilt, L, W } = PANELS;
  const panels: THREE.BufferGeometry[] = [], rack: THREE.BufferGeometry[] = [];
  for (const p of list) {
    const g = new THREE.BoxGeometry(W, 0.04, L);
    // uv of the top face spans the panel: BoxGeometry already maps 0..1 per face
    g.rotateX(tilt); g.translate(p.c[0], p.c[1], p.c[2]);
    panels.push(g);
  }
  for (const zLow of PANELS.rows) {
    const x0 = 12.9, x1 = 12.9 + 6 * 1.04, xm = (x0 + x1) / 2;
    const yLow = ROOF.y + 0.42, zHigh = zLow - L * Math.cos(tilt), yHigh = yLow + L * Math.sin(tilt);
    // two rails under the panels, legs, feet blocks
    for (const t of [0.2, 0.8]) {
      const z = zLow - t * L * Math.cos(tilt), y = yLow + t * L * Math.sin(tilt) - 0.05;
      rack.push(box(x1 - x0 + 0.1, 0.05, 0.05, xm, y, z));
    }
    for (let k = 0; k <= 3; k++) {
      const x = x0 + 0.1 + k * (x1 - x0 - 0.2) / 3;
      rack.push(box(0.05, yLow - ROOF.y, 0.05, x, (ROOF.y + yLow) / 2, zLow - 0.15));
      rack.push(box(0.05, yHigh - ROOF.y - 0.05, 0.05, x, (ROOF.y + yHigh - 0.05) / 2, zHigh + 0.1));
      // diagonal brace from the foot of the low leg up to the top of the high leg (under the panels)
      const ba = new THREE.Vector3(x, ROOF.y + 0.08, zLow - 0.15), bb = new THREE.Vector3(x, yHigh - 0.1, zHigh + 0.12);
      const bl = ba.distanceTo(bb), brace = new THREE.BoxGeometry(0.035, bl, 0.035);
      brace.translate(0, bl / 2, 0);
      brace.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), bb.clone().sub(ba).normalize()));
      brace.translate(ba.x, ba.y, ba.z);
      rack.push(brace);
      rack.push(box(0.3, 0.1, 0.3, x, ROOF.y + 0.05, zLow - 0.15), box(0.3, 0.1, 0.3, x, ROOF.y + 0.05, zHigh + 0.1));
    }
  }
  // junction box
  const jb = mergeG([box(0.12, 0.32, 0.26, SOLAR_WORK.box[0], SOLAR_WORK.box[1], SOLAR_WORK.box[2]),
    box(0.05, SOLAR_WORK.box[1] - 0.16 - ROOF.y, 0.05, SOLAR_WORK.box[0] + 0.08, (SOLAR_WORK.box[1] - 0.16 + ROOF.y) / 2, SOLAR_WORK.box[2]),
    box(0.22, 0.06, 0.22, SOLAR_WORK.box[0] + 0.08, ROOF.y + 0.03, SOLAR_WORK.box[2])]);
  // the cable: junction box -> along the roof -> over the west parapet -> down the facade to the top of his window
  const W0 = HOME_WINDOW.center, wz = W0[2] + HOME_WINDOW.width / 2 + 0.12, wy = W0[1] + HOME_WINDOW.height / 2;
  const pts = [
    [SOLAR_WORK.box[0] - 0.02, SOLAR_WORK.box[1] - 0.16, SOLAR_WORK.box[2] - 0.06], [12.74, ROOF.y + 0.12, 23.45], [12.6, ROOF.y + 0.025, 22.7],
    [12.1, ROOF.y + 0.02, 21.2], [11.2, ROOF.y + 0.02, 19.0], [10.5, ROOF.y + 0.03, wz + 0.25], [10.32, ROOF.y + 0.5, wz], [10.25, ROOF.top + 0.03, wz],
    [9.98, ROOF.top - 0.05, wz], [9.97, ROOF.y - 0.4, wz], [9.97, wy + 0.25, wz], [10.05, wy + 0.05, wz - 0.03],
  ].map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const cable = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.2), 160, 0.011, 6, false);
  return { panels: mergeG(panels.map((g) => g)), panelsUV: panels, rack: mergeG(rack), jb, cable };
});

// ---------------------------------------------------------------- tools (s8)
const toolParts = () => memo("last-roof-tools", () => {
  const card: THREE.BufferGeometry[] = [], dark: THREE.BufferGeometry[] = [], orange: THREE.BufferGeometry[] = [];
  card.push(box(1.12, 0.06, 1.8, 15.6, ROOF.y + 0.03, 21.3), box(1.1, 0.06, 1.75, 15.75, ROOF.y + 0.09, 21.25));   // flattened panel boxes
  const reel = new THREE.CylinderGeometry(0.22, 0.22, 0.16, 18); reel.rotateZ(Math.PI / 2); reel.translate(13.6, ROOF.y + 0.22, 21.6); dark.push(reel);
  orange.push(box(0.42, 0.12, 0.3, 11.75, ROOF.y + 0.06, 24.75));                                                  // drill case
  return { card: mergeG(card), dark: mergeG(dark), orange: mergeG(orange) };
});

export type HomeRoofProps = { solar?: boolean; tools?: boolean };
export const HomeRoof: React.FC<HomeRoofProps> = ({ solar = false, tools = false }) => {
  const objs = useMemo(() => {
    const R = roofParts(), g = new THREE.Group();
    g.add(mesh(R.plaster, std("#d9cdb6", 0.95)), mesh(R.metal, std("#9a9d9f", 0.45, 0.7)), mesh(R.dark, std("#2c3230", 0.6, 0.3)), mesh(R.grey, std("#8c8d8a", 0.75, 0.2)));
    const sol = new THREE.Group();
    const S = solarParts(), pm = panelMat();
    for (const pg of S.panelsUV) sol.add(mesh(pg, pm));
    sol.add(mesh(S.rack, std("#b5b9bc", 0.4, 0.8)), mesh(S.jb, std("#c9cbc6", 0.6, 0.1)), mesh(S.cable, std("#141516", 0.55, 0.0)));
    const T = toolParts(), tl = new THREE.Group();
    tl.add(mesh(T.card, std("#b08a5c", 0.95)), mesh(T.dark, std("#2a2b2d", 0.7)), mesh(T.orange, std("#d4672a", 0.55)));
    g.add(sol, tl);
    return { g, sol, tl };
  }, []);
  objs.sol.visible = solar;
  objs.tl.visible = tools;
  return <primitive object={objs.g} dispose={null} />;
};

/** the cordless drill he holds (local: grip along -y, chuck toward +z), for youMats-attached placement */
export const drillGeo = () => memo("last-drill", () => ({
  body: mergeG([box(0.07, 0.07, 0.2, 0, 0.02, 0.03), box(0.05, 0.14, 0.06, 0, -0.07, -0.02)]),
  bat: box(0.08, 0.05, 0.1, 0, -0.16, -0.01),
  chuck: (() => { const g = new THREE.CylinderGeometry(0.018, 0.022, 0.06, 10); g.rotateX(Math.PI / 2); g.translate(0, 0.02, 0.16); return g; })(),
  bit: (() => { const g = new THREE.CylinderGeometry(0.003, 0.003, 0.07, 6); g.rotateX(Math.PI / 2); g.translate(0, 0.02, 0.22); return g; })(),
}));
export const Drill: React.FC<{ matrix: THREE.Matrix4 }> = ({ matrix }) => {
  const o = useMemo(() => {
    const D = drillGeo(), g = new THREE.Group();
    g.add(mesh(D.body, std("#d4672a", 0.5)), mesh(D.bat, std("#2a2b2d", 0.6)), mesh(D.chuck, std("#3a3b3d", 0.4, 0.6)), mesh(D.bit, std("#b0b2b4", 0.3, 0.9)));
    g.matrixAutoUpdate = false;
    return g;
  }, []);
  o.matrix.copy(matrix);
  o.matrixWorldNeedsUpdate = true;
  return <primitive object={o} dispose={null} />;
};
