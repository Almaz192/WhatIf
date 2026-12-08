// What If 04 "Ten Million" (agent D): s4 "move to a town where nobody knows you" - the country road into the small town
// from the west and the "WELCOME TO QUIETVILLE" sign (a made-up town, POP. 1,204). It continues agent C's main street
// (town.tsx: the street runs along x, roadway z in [-5, 5] at y = -0.15, its west end at x = TOWN.x0 = -95): the same
// asphalt level and lanes run on west (to x = -1000) with gravel shoulders, a rail fence and wooden utility poles to
// x = -420; the verges, fields and roadside trees around it come from backdrop.tsx (rendered by <MainStreet>). Use with C's <TownLight> and <MainStreet>.
//   <ArrivalRoad />          the road west of the town, verges, fence, poles, trees
//   <WelcomeSign />          the sign (SIGN: position, yaw), its flower bed
//   OLD_CAR                  the old car's look; <OldCar> (arrivalCar.tsx) turns its wheels
// Real metres, y up, +x east. Everything NOINK; geometry / textures / materials built once per page (memo).
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { usePBR } from "../../engine/assets";
import { memo, rng } from "../util";
import { box, cvTex, cyl, cylAB, mergeParts, Parts, PartsMesh, quad, spacedText, std, useDFonts, D_SERIF, D_SANS, V3 } from "./passportKit";

export const ROAD = { x0: -1000, x1: -95, y: -0.15, half: 5, shoulder: 1.4 };
/** the fence and the utility poles stop here (the road runs on into the fields; backdrop.tsx has the land around it) */
const FAR_X = -420;
/** the sign on the south verge, facing the incoming (eastbound) traffic, turned a little toward the road */
export const SIGN = { pos: [-100, 0, 8.3] as V3, yaw: -1.95, w: 3.7, h: 1.75, y0: 0.85 };
export const OLD_CAR = { kind: "sedan" as const, color: "#8a6f52", dust: 0.22 };
export const TOWN_NAME = "QUIETVILLE";

// ---------------------------------------------------------------- the sign
const signTex = () => cvTex("arr:sign", 1480, 700, (g) => {
  const W = 1480, H = 700;
  g.fillStyle = "#1f4a3c"; g.fillRect(0, 0, W, H);
  g.fillStyle = "#f1e8d0"; g.fillRect(26, 26, W - 52, H - 52);
  g.strokeStyle = "#1f4a3c"; g.lineWidth = 8; g.strokeRect(50, 50, W - 100, H - 100);
  g.textBaseline = "alphabetic"; g.fillStyle = "#1f4a3c";
  g.font = `600 78px ${D_SANS}`; spacedText(g, "WELCOME TO", W / 2, 190, 78, 0.28, "center");
  g.fillStyle = "#7b2a26"; g.font = `250px ${D_SERIF}`; spacedText(g, TOWN_NAME, W / 2, 445, 250, 0.03, "center");
  g.fillStyle = "#1f4a3c"; g.font = `600 64px ${D_SANS}`; spacedText(g, "POP. 1,204", W / 2, 580, 64, 0.22, "center");
  // painted weathering
  const r = rng(12);
  for (let i = 0; i < 1600; i++) { g.fillStyle = `rgba(90,70,40,${r() * 0.05})`; g.fillRect(r() * W, r() * H, 1 + r() * 4, 1 + r() * 3); }
});
const signMats = () => memo("tenD:arr:signMats", () => ({
  face: std({ map: signTex(), roughness: 0.7 }),
  wood: std({ color: "#6a4a30", roughness: 0.85 }), back: std({ color: "#3b4a40", roughness: 0.8 }),
  soil: std({ color: "#4a3a2a", roughness: 1 }), leaf: std({ color: "#4f7a36", roughness: 0.9, flatShading: true }),
  red: std({ color: "#c0392b", roughness: 0.8 }), yellow: std({ color: "#e0b040", roughness: 0.8 }), white: std({ color: "#f3efe4", roughness: 0.8 }),
}) as Record<string, THREE.Material>);
const signGeo = () => memo("tenD:arr:signGeo", () => {
  const P: Parts = {}, { w, h, y0 } = SIGN;
  box(P, "back", [-w / 2, w / 2], [y0, y0 + h], [-0.1, -0.02]);
  for (const sx of [-1, 1]) {
    box(P, "wood", [sx * (w / 2 - 0.25) - 0.08, sx * (w / 2 - 0.25) + 0.08], [-0.3, y0 + h + 0.12], [-0.2, -0.1]);
    box(P, "wood", [sx * (w / 2 - 0.25) - 0.1, sx * (w / 2 - 0.25) + 0.1], [y0 + h + 0.1, y0 + h + 0.16], [-0.22, -0.08]);
  }
  box(P, "wood", [-w / 2 - 0.05, w / 2 + 0.05], [y0 + h, y0 + h + 0.07], [-0.13, 0.03]);
  box(P, "wood", [-w / 2 - 0.05, w / 2 + 0.05], [y0 - 0.07, y0], [-0.13, 0.03]);
  // flower bed at the foot (low mound, shrubs, little blossoms)
  box(P, "soil", [-w / 2 - 0.2, w / 2 + 0.2], [-0.05, 0.12], [-0.6, 0.55]);
  const r = rng(31), ico = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 26; i++) {
    const g = ico.clone(), s = 0.16 + r() * 0.14; g.scale(s, s * 0.8, s); g.translate(-w / 2 + r() * w, 0.12 + s * 0.4, -0.45 + r() * 0.9);
    (P.leaf ??= []).push(g.toNonIndexed());
  }
  for (let i = 0; i < 60; i++) {
    const g = ico.clone(), s = 0.035; g.scale(s, s, s); g.translate(-w / 2 + r() * w, 0.3 + r() * 0.12, -0.45 + r() * 0.95);
    const k = i % 3 === 0 ? "red" : i % 3 === 1 ? "yellow" : "white";
    (P[k] ??= []).push(g.toNonIndexed());
  }
  for (const k of ["leaf", "red", "yellow", "white"]) P[k] = P[k].map((g) => { g.deleteAttribute("uv"); g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; });
  return mergeParts(P);
});
const faceGeo = () => memo("tenD:arr:face", () => { const g = new THREE.PlaneGeometry(SIGN.w, SIGN.h); g.translate(0, SIGN.y0 + SIGN.h / 2, -0.015); return g; });
export const WelcomeSign: React.FC = () => {
  const fonts = useDFonts();
  if (!fonts) return null;
  const M = signMats();
  return (
    <group position={SIGN.pos} rotation={[0, SIGN.yaw, 0]}>
      <PartsMesh geos={signGeo()} mats={M} />
      <mesh geometry={faceGeo()} material={M.face} layers={NOINK} receiveShadow castShadow />
    </group>
  );
};

// ---------------------------------------------------------------- the road west of town
const roadGeo = () => memo("tenD:arr:road", () => {
  const P: Parts = {}, { x0, x1, y, half, shoulder } = ROAD;
  box(P, "asphalt", [x0, x1], [y - 0.3, y], [-half, half], 4);
  // lines: double yellow centre, white edges (raised 4 mm, never coplanar)
  for (const dz of [-0.12, 0.12]) box(P, "yellow", [x0, x1], [y, y + 0.004], [dz - 0.05, dz + 0.05]);
  for (const s of [-1, 1]) box(P, "white", [x0, x1], [y, y + 0.004], [s * (half - 0.35) - 0.06, s * (half - 0.35) + 0.06]);
  // gravel shoulders, then the grass verges (slightly higher)
  for (const s of [-1, 1]) box(P, "gravel", [x0, x1], [y - 0.3, y - 0.02], s < 0 ? [-half - shoulder, -half] : [half, half + shoulder], 2);
  // (the verges and the land beyond: the terrain of backdrop.tsx, cut down along the road strip)
  // a split-rail fence along the north verge, wooden utility poles along the south verge
  for (let x = FAR_X + 5; x < x1 - 8; x += 3) box(P, "fence", [x - 0.07, x + 0.07], [-0.1, 1.05], [-13.07, -12.93]);
  for (const yy of [0.45, 0.9]) box(P, "fence", [FAR_X + 5, x1 - 8], [yy - 0.06, yy + 0.06], [-13.04, -12.96]);
  for (let x = x1 - 22; x > FAR_X; x -= 38) {
    cyl(P, "pole", [x, 11.5], [-0.1, 9.2], 0.14, 0.12, 10);
    box(P, "pole", [x - 0.08, x + 0.08], [8.4, 8.55], [10.4, 12.6]);
  }
  return mergeParts(P);
});
/** the wires between the poles (thin dark tubes with a sag) */
const wireGeo = () => memo("tenD:arr:wires", () => {
  const P: Parts = {};
  const xs: number[] = []; for (let x = ROAD.x1 - 22; x > FAR_X; x -= 38) xs.push(x);
  for (let i = 0; i < xs.length - 1; i++) for (const z of [10.6, 12.4]) {
    const n = 10;
    for (let k = 0; k < n; k++) {
      const u0 = k / n, u1 = (k + 1) / n, sag = (u: number) => 8.5 - 0.9 * 4 * u * (1 - u);
      cylAB(P, "wire", [xs[i] + (xs[i + 1] - xs[i]) * u0, sag(u0), z], [xs[i] + (xs[i + 1] - xs[i]) * u1, sag(u1), z], 0.018, 5);
    }
  }
  return mergeParts(P);
});
const useRoadMats = () => {
  const grass = usePBR({ albedo: "ten/grass004/color.jpg", normal: "ten/grass004/normal_gl.jpg", roughness: "ten/grass004/roughness.jpg", repeat: [1, 1], color: "#c9d6a8" });
  const asphalt = usePBR({ albedo: "ten/asphalt_04/color.jpg", normal: "ten/asphalt_04/normal_gl.jpg", arm: "ten/asphalt_04/arm.jpg", repeat: [1, 1], color: "#b8b6b2", metalness: 0 });
  return React.useMemo(() => (grass && asphalt ? {
    grass, asphalt, gravel: std({ color: "#8f8676", roughness: 1, map: asphalt.map }),
    yellow: std({ color: "#d9b23a", roughness: 0.8 }), white: std({ color: "#e4e2da", roughness: 0.8 }),
    fence: std({ color: "#8a7356", roughness: 0.9 }), pole: std({ color: "#5c4a38", roughness: 0.9 }), wire: std({ color: "#1e1e1e", roughness: 0.8 }),
  } as Record<string, THREE.Material> : null), [grass, asphalt]);
};
export const ArrivalRoad: React.FC = () => {
  const M = useRoadMats();
  if (!M) return null;
  return (
    <>
      <PartsMesh geos={roadGeo()} mats={M} noCast={["asphalt", "grass", "gravel", "yellow", "white"]} />
      <PartsMesh geos={wireGeo()} mats={M} noCast={["wire"]} />
    </>
  );
};
export { quad };
