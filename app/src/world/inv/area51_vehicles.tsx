// What If 02 "Invisible", segment 4 (Area 51, agent D): the base's vehicles, all our own designs with no insignia,
// flags, numbers or logos. Real metres, +z = forward, origin on the ground under the vehicle's centre; world on NOINK.
//   <Tank>  a boxy main battle tank: sloped glacis hull, banded tracks with six road wheels a side, side skirts, an
//           angular turret (yaw `turret`, deg) with a long gun, a cupola, a turret lamp and two whip antennas.
//           `roll` (m driven) turns the wheels and runs the track ribs; `lights` 0..1 its headlamps.
//   <Jet>   a delta-canard twin-tail fighter jet in mid grey: canopy, intakes, two nozzles, nav lights (red port,
//           green starboard, white tail strobe); `gear` parked on its wheels, `burner` 0..1 the afterburner glow.
//   <Jeep>  the boxy patrol utility car (from draft 1) with headlamps (glow + a light pool on the ground).
// Render-safe: geometry built once per page (memo), materials per mount (useMemo), moving parts set during render.
import React, { useMemo } from "react";
import * as THREE from "three";
import { memo, mesh, noInk } from "../util";
import { addBox, addCyl, mergeParts, stdMat, glowMat, ribNormal, haloTex } from "./area51";
import type { V3 } from "./area51";

type Parts = Record<string, THREE.BufferGeometry[]>;
const D2R = Math.PI / 180;

/** a shape in the (z, y) side plane extruded across x (centred), for hulls and fins */
function sideExtrude(pts: [number, number][], width: number, holes: [number, number][][] = []) {
  const sh = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  for (const h of holes) sh.holes.push(new THREE.Path(h.map(([z, y]) => new THREE.Vector2(z, y))));
  const g = new THREE.ExtrudeGeometry(sh, { depth: width, bevelEnabled: false, curveSegments: 10 });
  g.rotateY(-Math.PI / 2);          // shape x -> +z, extrusion -> -x
  g.translate(width / 2, 0, 0);
  return g;
}
/** a shape in the top (x, z) plane extruded up by h */
function topExtrude(pts: [number, number][], h: number) {
  const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 8 });
  g.rotateX(-Math.PI / 2);          // shape y -> -z, extrusion -> +y
  return g;
}
/** a stadium (rounded-end loop) outline in (z, y): centre z0..z1 at height yc, radius r */
const stadium = (z0: number, z1: number, yc: number, r: number, n = 10): [number, number][] => {
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + (i / n) * Math.PI; out.push([z1 + Math.cos(a) * r, yc + Math.sin(a) * r]); }
  for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + (i / n) * Math.PI; out.push([z0 + Math.cos(a) * r, yc + Math.sin(a) * r]); }
  return out;
};

// ---------------------------------------------------------------- tank
export const TANK = { wheelR: 0.36, wheelZ: [-2.45, -1.47, -0.49, 0.49, 1.47, 2.45], trackX: 1.5, turretAt: [0, 1.5, -0.35] as V3, gunY: 0.36, gunLen: 5.2 };
const tankHullGeo = () => memo("a51-tank-hull", () => {
  const P: Parts = {};
  (P.paint ??= []).push(sideExtrude([[-3.3, 0.55], [3.25, 0.55], [3.45, 0.98], [2.3, 1.5], [-3.4, 1.46]], 2.3));
  for (const s of [-1, 1]) {
    addBox(P, "paint", [s * 1.5, 1.44, 0.05], [0.78, 0.07, 6.95]);                        // track guards
    addBox(P, "paint", [s * 1.87, 1.1, 0.25], [0.06, 0.62, 6.1]);                          // side skirts
    addBox(P, "dark", [s * 1.87, 0.81, 0.25], [0.07, 0.05, 6.1]);
    addBox(P, "dark", [s * 1.2, 1.37, 3.33], [0.34, 0.2, 0.12]);                           // headlamp housings
    addBox(P, "paint", [s * 1.5, 1.5, -3.3], [0.7, 0.4, 0.3]);                            // rear stowage boxes
  }
  addBox(P, "dark", [0, 1.52, -1.2], [1.8, 0.06, 1.6]);                                     // engine deck grille
  for (let i = 0; i < 7; i++) addBox(P, "paint", [0, 1.555, -1.9 + i * 0.23], [1.7, 0.03, 0.06]);
  addBox(P, "paint", [0, 1.62, 2.55], [0.55, 0.1, 0.4]);                                    // driver's hatch
  addBox(P, "dark", [0, 1.6, 2.83], [0.4, 0.06, 0.06]);
  for (const x of [-0.8, 0.8]) addCyl(P, "dark", [x, 0.72, 3.35], [x, 0.72, 3.5], 0.08, 8);  // tow hooks
  return mergeParts(P);
});
const tankTrackGeo = () => memo("a51-tank-track", () => {
  const P: Parts = {};
  const outer = stadium(-2.95, 2.95, 0.5, 0.5, 12), inner = stadium(-2.95, 2.95, 0.5, 0.39, 12).reverse();
  for (const s of [-1, 1]) {
    const g = sideExtrude(outer, 0.66, [inner]);
    g.translate(s * TANK.trackX, 0, 0);
    (P.track ??= []).push(g);
    for (const z of TANK.wheelZ) {
      addCyl(P, "wheel", [s * (TANK.trackX - 0.27), 0.42, z], [s * (TANK.trackX + 0.27), 0.42, z], TANK.wheelR, 18);
      addCyl(P, "hub", [s * (TANK.trackX + 0.27), 0.42, z], [s * (TANK.trackX + 0.31), 0.42, z], 0.14, 10);
    }
    for (const z of [-2.95, 2.95]) addCyl(P, "wheel", [s * (TANK.trackX - 0.25), 0.5, z], [s * (TANK.trackX + 0.25), 0.5, z], 0.37, 14);   // idler / sprocket
  }
  return mergeParts(P);
});
const tankTurretGeo = () => memo("a51-tank-turret", () => {
  const P: Parts = {};
  (P.paint ??= []).push(topExtrude([[-1.3, -1.7], [1.3, -1.7], [1.5, 0.1], [0.9, 1.5], [-0.9, 1.5], [-1.5, 0.1]], 0.7));
  const top = topExtrude([[-1.15, -1.55], [1.15, -1.55], [1.3, 0.1], [0.78, 1.3], [-0.78, 1.3], [-1.3, 0.1]], 0.08); top.translate(0, 0.7, 0); (P.paint ??= []).push(top);
  addBox(P, "paint", [0, 0.38, 1.62], [0.78, 0.46, 0.36]);                                   // mantlet
  addCyl(P, "gun", [0, TANK.gunY, 1.7], [0, TANK.gunY, 1.7 + TANK.gunLen], 0.085, 14);
  addCyl(P, "gun", [0, TANK.gunY, 3.4], [0, TANK.gunY, 4.1], 0.135, 14);                     // fume extractor
  addBox(P, "gun", [0, TANK.gunY, 1.7 + TANK.gunLen], [0.26, 0.2, 0.3]);                      // muzzle brake
  addCyl(P, "paint", [0.55, 0.78, -0.45], [0.55, 1.0, -0.45], 0.33, 16);                     // cupola
  addCyl(P, "dark", [0.55, 1.0, -0.45], [0.55, 1.05, -0.45], 0.28, 16);
  addCyl(P, "paint", [-0.55, 0.78, -0.65], [-0.55, 0.86, -0.65], 0.27, 14);                  // loader hatch
  addBox(P, "dark", [0, 0.4, -1.95], [2.3, 0.5, 0.5]);                                      // bustle rack
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) addCyl(P, "dark", [s * 1.25, 0.42 + i * 0.12, 0.6], [s * 1.5, 0.48 + i * 0.12, 1.0], 0.05, 8);   // smoke dischargers
    addCyl(P, "dark", [s * 0.9, 0.78, -1.5], [s * 0.95, 3.1, -1.6], 0.008, 4);             // whip antennas
  }
  addBox(P, "dark", [-0.95, 0.98, 0.75], [0.3, 0.24, 0.3]);                                 // turret lamp
  return mergeParts(P);
});

export type TankProps = { position: V3; yaw?: number; turret?: number; gunUp?: number; roll?: number; lights?: number; color?: string };
export const Tank: React.FC<TankProps> = ({ position, yaw = 0, turret = 0, gunUp = 0, roll = 0, lights = 0, color = "#5d6140" }) => {
  const parts = useMemo(() => {
    const H = tankHullGeo(), T = tankTrackGeo(), R = tankTurretGeo();
    const paint = stdMat({ color, rough: 0.78, metal: 0.15, key: "tpaint" });
    const dark = stdMat({ color: "#2b2b27", rough: 0.7, metal: 0.3, key: "tdark" });
    const trackTex = ribNormal().clone(); trackTex.wrapS = trackTex.wrapT = THREE.RepeatWrapping; trackTex.repeat.set(24, 1); trackTex.needsUpdate = true;
    const track = stdMat({ color: "#252422", rough: 0.85, metal: 0.35, normalMap: trackTex, normalScale: 1.2, key: "ttrack" });
    const wheel = stdMat({ color: "#3d4033", rough: 0.75, metal: 0.2, key: "twheel" }), hub = stdMat({ color: "#1e1e1c", rough: 0.6, metal: 0.4, key: "thub" });
    const g = new THREE.Group(), turretG = new THREE.Group(), wheels = new THREE.Group();
    g.add(mesh(H.paint, paint), mesh(H.dark, dark), mesh(T.track, track));
    wheels.add(mesh(T.wheel, wheel), mesh(T.hub, hub)); g.add(wheels);
    const gunM = stdMat({ color: "#4f5338", rough: 0.6, metal: 0.3, key: "tgun" });
    turretG.add(mesh(R.paint, paint), mesh(R.dark, dark), mesh(R.gun, gunM));
    turretG.position.set(...TANK.turretAt); g.add(turretG);
    const lampM = glowMat("#fff0cf", 1), lamps = new THREE.Group();
    for (const s of [-1, 1]) { const l = mesh(new THREE.CircleGeometry(0.075, 16), lampM, [false, false]); l.position.set(s * 1.2, 1.37, 3.395); lamps.add(l); }
    g.add(lamps);
    return { g: noInk(g), turretG, trackTex, lampM, lamps };
  }, [color]);
  parts.g.position.set(...position); parts.g.rotation.set(0, yaw * D2R, 0);
  parts.turretG.rotation.set(0, turret * D2R, 0);
  parts.turretG.children[2].rotation.set(-gunUp * D2R, 0, 0);
  parts.trackTex.offset.set(-roll / 0.3, 0);
  parts.lampM.color.set("#fff0cf").multiplyScalar(6 * lights); parts.lamps.visible = lights > 0.01;
  return <primitive object={parts.g} dispose={null} />;
};

// ---------------------------------------------------------------- jet
export const JET = { len: 16, span: 11.6, bodyY: 1.95 };
const jetGeo = () => memo("a51-jet", () => {
  const P: Parts = {};
  const prof: [number, number][] = [[0, 8.2], [0.16, 7.7], [0.36, 6.9], [0.62, 5.5], [0.84, 3.6], [0.95, 1.2], [0.96, -2.0], [0.9, -4.6], [0.8, -6.3], [0.74, -7.0]];
  const body = new THREE.LatheGeometry(prof.map(([r, z]) => new THREE.Vector2(r, z)), 28);
  body.rotateX(Math.PI / 2); body.scale(1.05, 0.78, 1); body.translate(0, JET.bodyY, 0);
  (P.body ??= []).push(body);
  const spine = new THREE.SphereGeometry(1, 20, 12); spine.scale(0.5, 0.42, 3.6); spine.translate(0, JET.bodyY + 0.55, -1.8); (P.body ??= []).push(spine);
  // wings, canards, stabilisers: flat plates in the (x, z) plane
  const plate = (pts: [number, number][], th: number, y: number, s: number) => {
    const q = s > 0 ? pts : pts.map(([x, z]) => [-x, z] as [number, number]).reverse();
    const g = topExtrude(q, th); g.translate(0, y - th / 2, 0); return g;
  };
  for (const s of [-1, 1]) {
    (P.body ??= []).push(plate([[0.7, 2.8], [5.5, -3.4], [5.8, -4.5], [0.7, -5.3]], 0.14, JET.bodyY - 0.1, s));
    (P.body ??= []).push(plate([[0.75, 5.7], [2.05, 4.55], [2.05, 4.2], [0.75, 4.25]], 0.07, JET.bodyY + 0.12, s));
    (P.body ??= []).push(plate([[0.7, -5.6], [2.6, -7.1], [2.6, -7.6], [0.7, -7.5]], 0.08, JET.bodyY - 0.05, s));
    // twin tails, canted outward
    const fin = sideExtrude([[-4.0, 0], [-5.7, 2.5], [-6.6, 2.5], [-7.1, 0]], 0.1);
    fin.rotateZ(-s * 18 * D2R); fin.translate(s * 0.78, JET.bodyY + 0.45, 0); (P.body ??= []).push(fin);
    // intakes and their dark mouths
    addBox(P, "body", [s * 1.0, JET.bodyY - 0.35, 1.2], [0.62, 0.72, 3.6]);
    addBox(P, "dark", [s * 1.0, JET.bodyY - 0.35, 3.0], [0.5, 0.58, 0.06]);
    // nozzles
    addCyl(P, "nozzle", [s * 0.42, JET.bodyY, -6.9], [s * 0.42, JET.bodyY, -7.8], 0.4, 18, 0.36);
    addCyl(P, "dark", [s * 0.42, JET.bodyY, -7.79], [s * 0.42, JET.bodyY, -7.82], 0.3, 18);
  }
  addBox(P, "dark", [0, JET.bodyY + 0.02, 7.6], [0.1, 0.1, 0.2]);                          // pitot
  return mergeParts(P);
});
const gearGeo = () => memo("a51-jet-gear", () => {
  const P: Parts = {};
  for (const [x, z, r] of [[0, 5.4, 0.32], [1.45, -1.6, 0.42], [-1.45, -1.6, 0.42]] as [number, number, number][]) {
    addCyl(P, "strut", [x, r, z], [x * 0.75, JET.bodyY - 0.45, z], 0.07, 8);
    addCyl(P, "tyre", [x - 0.14, r, z], [x + 0.14, r, z], r, 16);
    addBox(P, "strut", [x * 0.85, JET.bodyY - 0.62, z], [0.08, 0.5, 0.9]);                // gear door
  }
  return mergeParts(P);
});
export type JetProps = { position: V3; yaw?: number; pitch?: number; bank?: number; gear?: boolean; burner?: number; f?: number; color?: string };
export const Jet: React.FC<JetProps> = ({ position, yaw = 0, pitch = 0, bank = 0, gear = true, burner = 0, f = 0, color = "#7a828c" }) => {
  const parts = useMemo(() => {
    const J = jetGeo(), G = gearGeo();
    const g = new THREE.Group();
    g.add(mesh(J.body, stdMat({ color, rough: 0.5, metal: 0.35, env: 1.1, key: "jbody" })), mesh(J.dark, stdMat({ color: "#1b1d21", rough: 0.6, key: "jdark" })),
      mesh(J.nozzle, stdMat({ color: "#4b4744", rough: 0.45, metal: 0.7, key: "jnoz" })));
    const canopy = mesh(new THREE.SphereGeometry(1, 24, 14).scale(0.44, 0.4, 1.65), stdMat({ color: "#16212c", rough: 0.08, metal: 0.7, env: 1.8, key: "jglass" }));
    canopy.position.set(0, JET.bodyY + 0.5, 4.3); g.add(canopy);
    const gearG = new THREE.Group(); gearG.add(mesh(G.strut, stdMat({ color: "#9aa0a6", rough: 0.5, metal: 0.5, key: "jstrut" })), mesh(G.tyre, stdMat({ color: "#18181a", rough: 0.9, key: "jtyre" }))); g.add(gearG);
    // nav lights (glow beads) and the afterburner cones (additive, from the nozzles backward)
    const bead = (c: string, at: V3) => { const m = mesh(new THREE.SphereGeometry(0.07, 10, 8), glowMat(c, 8), [false, false]); m.position.set(...at); const h = mesh(new THREE.PlaneGeometry(1.3, 1.3), glowMat(c, 0.9, haloTex(), THREE.DoubleSide), [false, false]); h.position.set(...at); return [m, h] as const; };
    const red = bead("#ff3a2a", [5.75, JET.bodyY - 0.1, -4.2]), green = bead("#3aff7a", [-5.75, JET.bodyY - 0.1, -4.2]), strobe = bead("#ffffff", [0, JET.bodyY + 2.8, -6.4]);
    for (const b of [red, green, strobe]) g.add(b[0], b[1]);
    const burnM = glowMat("#ffb36a", 1, null, THREE.DoubleSide), coreM = glowMat("#cfe2ff", 1, null, THREE.DoubleSide);
    const burns = new THREE.Group();
    for (const s of [-1, 1]) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.34, 3.2, 16, 1, true).translate(0, -1.6, 0).rotateX(Math.PI / 2), burnM); c.position.set(s * 0.42, JET.bodyY, -7.8); c.rotateY(Math.PI); burns.add(c);
      const k = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.4, 12, 1, true).translate(0, -0.7, 0).rotateX(Math.PI / 2), coreM); k.position.set(s * 0.42, JET.bodyY, -7.8); k.rotateY(Math.PI); burns.add(k);
      const disc = mesh(new THREE.CircleGeometry(0.3, 16), glowMat("#ffd8a8", 3), [false, false]); disc.position.set(s * 0.42, JET.bodyY, -7.83); disc.rotation.y = Math.PI; burns.add(disc);
    }
    g.add(burns);
    // the landing lights under the nose (white, they light the night in front of it)
    const land = bead("#fff6e0", [0, JET.bodyY - 0.55, 5.6]);
    g.add(land[0], land[1]);
    return { g: noInk(g), gearG, burns, burnM, coreM, strobe, land };
  }, [color]);
  const P = parts;
  P.g.position.set(...position); P.g.rotation.set(-pitch * D2R, yaw * D2R, -bank * D2R, "YXZ");
  P.gearG.visible = gear;
  P.burns.visible = burner > 0.01;
  P.burnM.color.set("#ff9a4a").multiplyScalar(1.6 * burner); P.coreM.color.set("#d8e6ff").multiplyScalar(2.4 * burner);
  const on = (f % 34) < 3 ? 1 : 0;                       // the white tail strobe blinks
  P.strobe[0].visible = P.strobe[1].visible = on > 0;
  P.land[0].visible = P.land[1].visible = !gear;
  return <primitive object={P.g} dispose={null} />;
};

// ---------------------------------------------------------------- jeep
/** the patrol jeep: boxy military utility car (olive paint, black tyres), facing +z */
const jeepGeo = () => memo("a51-jeep", () => {
  const P: Parts = {};
  addBox(P, "paint", [0, 0.78, -0.25], [1.5, 0.5, 2.1]);
  addBox(P, "paint", [0, 0.92, 1.12], [1.32, 0.34, 1.05], [-0.05, 0, 0]);
  for (const s of [-1, 1]) {
    addBox(P, "paint", [s * 0.74, 0.88, 1.2], [0.3, 0.08, 0.95]);
    addBox(P, "paint", [s * 0.74, 0.86, -0.85], [0.3, 0.08, 0.8]);
    addBox(P, "dark", [s * 0.52, 0.86, 1.66], [0.18, 0.18, 0.06]);
  }
  addBox(P, "dark", [0, 0.82, 1.66], [0.62, 0.42, 0.05]);
  for (let i = -3; i <= 3; i++) addBox(P, "paint", [i * 0.085, 0.82, 1.69], [0.03, 0.4, 0.02]);
  addBox(P, "dark", [0, 0.55, 1.75], [1.5, 0.12, 0.12]);
  addBox(P, "dark", [0, 0.5, -1.33], [1.4, 0.12, 0.1]);
  addBox(P, "paint", [0, 1.42, 0.55], [1.38, 0.62, 0.05], [-0.2, 0, 0]);
  addBox(P, "glass", [0, 1.42, 0.575], [1.2, 0.48, 0.02], [-0.2, 0, 0]);
  for (const s of [-1, 1]) { addBox(P, "seat", [s * 0.34, 1.0, -0.2], [0.5, 0.14, 0.5]); addBox(P, "seat", [s * 0.34, 1.25, -0.47], [0.5, 0.45, 0.12], [0.15, 0, 0]); }
  addBox(P, "dark", [0, 1.12, 0.32], [0.08, 0.3, 0.08], [-0.6, 0, 0]);
  addCyl(P, "dark", [0.34, 1.32, 0.22], [0.34, 1.35, 0.26], 0.17, 20);
  addCyl(P, "tyre", [0, 1.0, -1.45], [0, 1.0, -1.67], 0.36, 22);
  addCyl(P, "paint", [0, 1.0, -1.66], [0, 1.0, -1.7], 0.18, 16);
  addCyl(P, "dark", [0.62, 1.0, -1.3], [0.66, 2.9, -1.3], 0.008, 5);
  for (const [x, z] of [[-0.68, 1.2], [0.68, 1.2], [-0.68, -0.85], [0.68, -0.85]]) {
    addCyl(P, "tyre", [x - 0.13, 0.38, z], [x + 0.13, 0.38, z], 0.38, 22);
    addCyl(P, "paint", [x - 0.14 * Math.sign(-x), 0.38, z], [x + 0.135 * Math.sign(x), 0.38, z], 0.2, 16);
  }
  return mergeParts(P);
});
/** the driver's seat (jeep space): where a seated person's root goes (driver on the left, +x) */
export const JEEP_SEAT: V3 = [0.34, 0.5, -0.12];
export type JeepProps = { position: V3; yaw?: number; lights?: number; pool?: boolean };
export const Jeep: React.FC<JeepProps> = ({ position, yaw = 0, lights = 0, pool = true }) => {
  const parts = useMemo(() => {
    const J = jeepGeo(), g = new THREE.Group();
    g.add(mesh(J.paint, stdMat({ color: "#5d5f3a", rough: 0.75, key: "jpaint" })), mesh(J.dark, stdMat({ color: "#262522", rough: 0.7, key: "jdark2" })),
      mesh(J.tyre, stdMat({ color: "#1b1a19", rough: 0.92, key: "jtyre2" })), mesh(J.seat, stdMat({ color: "#3d3a30", rough: 0.9, key: "jseat" })),
      mesh(J.glass, stdMat({ color: "#2a3540", rough: 0.08, metal: 0.5, key: "jglass2" })));
    const lampM = glowMat("#fff1d0", 1), haloM = glowMat("#ffe6b8", 1, haloTex(), THREE.DoubleSide), lamps = new THREE.Group();
    for (const s of [-1, 1]) {
      const l = mesh(new THREE.CircleGeometry(0.075, 16), lampM, [false, false]); l.position.set(s * 0.52, 0.86, 1.7); lamps.add(l);
      const h = mesh(new THREE.PlaneGeometry(0.9, 0.9), haloM, [false, false]); h.position.set(s * 0.52, 0.86, 1.74); lamps.add(h);
    }
    g.add(lamps);
    // headlamp light (a spot from between the lamps, ahead and down onto the road)
    const spot = new THREE.SpotLight("#ffe9c4", 0, 26, 0.55, 0.6, 1.4); spot.position.set(0, 0.9, 1.8); spot.target.position.set(0, 0, 9); g.add(spot, spot.target);
    return { g: noInk(g), lampM, haloM, lamps, spot };
  }, []);
  parts.g.position.set(...position); parts.g.rotation.set(0, yaw * D2R, 0);
  parts.lampM.color.set("#fff1d0").multiplyScalar(7 * lights); parts.haloM.color.set("#ffe6b8").multiplyScalar(0.7 * lights);
  parts.lamps.visible = lights > 0.01;
  parts.spot.intensity = pool ? 40 * lights : 0;
  return <primitive object={parts.g} dispose={null} />;
};
