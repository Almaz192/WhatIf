// READY (agent A, 2026-12-10): stable API below; detail / look may still be tuned (never the signatures).
// What If 06 - the space station EXTERIOR in the shared world frame (layout.ts): white quilted-blanket modules (the
// friend's lab along x, a node, an aft module), the airlock (axis z) with the outer hatch facing +z (`hatch` 0..1 opens
// it outward on its left hinge, ~105 deg), yellow handrails, the lab window (a real hole: the lab interior from
// module.tsx shows through it with `interior`), a long silver truss above with FOUR huge solar wings (dark blue cells,
// gold blanket boxes), white radiators, an antenna dish, two floodlights by the hatch. No flags, logos or text except
// the small hatch number. Everything far is mip-mapped / thick enough not to shimmer.
//   <Station hatch? interior? airlockInterior? lamps? detail? />
//   anchors (world): HATCH, RAIL (+ railAt), RAIL_TOP, WINDOW, WINCH, WINCH_OUT (re-exported from layout.ts)
import React, { useContext, useEffect, useMemo } from "react";
import * as THREE from "three";
import { StageCtx } from "../../engine/context";
import { AIR, AFT, HATCH, LAB, NODE, PORTHOLE, RAIL, RAIL_TOP, TRUSS, WINDOW, WING, WINGS_X } from "./layout";
import { cellTex, goldTex, mliTex, numberTex, panelTex, withHoles } from "./mats";
import { Module } from "./module";
import { Airlock } from "./airlock";
export { HATCH, RAIL, RAIL_TOP, WINDOW, WINCH, WINCH_OUT, railAt } from "./layout";

type V3 = [number, number, number];
export type StationProps = {
  hatch?: number;             // outer hatch 0 closed .. 1 open (swung out ~105 deg on its left hinge)
  interior?: boolean;         // render the lab interior (module.tsx) behind the window (default false)
  airlockInterior?: boolean;  // render the airlock interior (airlock.tsx) behind the open hatch (default: hatch > 0)
  lamp?: "red" | "green" | "off";   // passed to the airlock interior
  lamps?: boolean;            // the two floodlights by the hatch glow (default true)
  detail?: boolean;           // small hull boxes etc. (default true)
  pulse?: number;             // the airlock lamp's brightness 0..1 (passed to the airlock interior; default 1)
  thermos?: boolean;          // the thermos in its clip inside the airlock (default true; false once it has flown out)
  far?: boolean;              // the truss, solar wings, radiators and dish (default true; false = only the modules, so a close shot
                              // has open black sky behind the hero)
};
const D2R = Math.PI / 180;

/** a cylinder along x / z with UVs in metres / 2.4 (blanket texture tiles), open ended */
const hullCyl = (r: number, len: number, axis: "x" | "z", key: string) => {
  const g = new THREE.CylinderGeometry(r, r, len, 72, Math.max(1, Math.round(len / 1.5)), true);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (2 * Math.PI * r) / 2.4, uv.getY(i) * len / 2.4);
  if (axis === "x") g.rotateZ(Math.PI / 2); else g.rotateX(Math.PI / 2);
  g.name = key;
  return g;
};
const G = new Map<string, THREE.BufferGeometry>();
const geo = <T extends THREE.BufferGeometry>(k: string, make: () => T): T => { let g = G.get(k) as T | undefined; if (!g) { g = make(); G.set(k, g); } return g; };

/** world-thickness compensation: a rail / thin member keeps ~1.6 px at distance d */
export const minThick = (r: number, d: number, fov: number, pxH = 1920) => Math.max(r, (0.8 * d * Math.tan((fov * D2R) / 2)) / (pxH / 2) * (pxH / 1920) * 1.0);

/** a yellow handrail from a to b on two standoffs (a, b world; the rail sits `off` out along `n`) */
export const Rail: React.FC<{ a: V3; b: V3; n?: V3; r?: number; mat: THREE.Material; post: THREE.Material }> = ({ a, b, n = [0, 0, 0], r = 0.022, mat, post }) => {
  const st = useContext(StageCtx);
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), mid = A.clone().add(B).multiplyScalar(0.5);
  const d = st ? mid.distanceTo(new THREE.Vector3(...st.cam.pos)) : 3;
  const rr = minThick(r, d, st?.cam.fov ?? 40);
  const len = A.distanceTo(B), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  const cyl = geo("rail:cyl", () => new THREE.CylinderGeometry(1, 1, 1, 14, 1, false));
  const N = new THREE.Vector3(...n);
  const posts = N.lengthSq() > 0 ? [0.1, 0.9].map((u) => {
    const p = A.clone().lerp(B, u), L = N.length();
    const qq = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), N.clone().normalize());
    return <mesh key={u} geometry={cyl} material={post} position={p.clone().addScaledVector(N, -0.5)} quaternion={qq} scale={[rr * 0.8, L, rr * 0.8]} castShadow receiveShadow />;
  }) : null;
  return (
    <>
      <mesh geometry={cyl} material={mat} position={mid} quaternion={q} scale={[rr, len, rr]} castShadow receiveShadow />
      {posts}
    </>
  );
};

export const Station: React.FC<StationProps> = ({ hatch = 0, interior = false, airlockInterior, lamp = "red", lamps = true, detail = true, pulse = 1, thermos = true, far = true }) => {
  const st = useContext(StageCtx);
  const f = st?.f ?? 0;
  const M = useMemo(() => {
    const mli = mliTex(f);
    const hull = withHoles(new THREE.MeshStandardMaterial({ map: mli, roughness: 0.82, metalness: 0, side: THREE.DoubleSide }), [
      { c: WINDOW.center, n: [0, 0, 1], r: WINDOW.r + 0.06 },
      { c: [AIR.x, 0, LAB.r], n: [0, 0, 1], r: AIR.rIn },
    ]);
    const airHull = withHoles(new THREE.MeshStandardMaterial({ map: mli, roughness: 0.82, side: THREE.DoubleSide }), [{ c: PORTHOLE.center, n: PORTHOLE.normal, r: PORTHOLE.r + 0.04 }]);
    const cap = withHoles(new THREE.MeshStandardMaterial({ map: mli, roughness: 0.8, side: THREE.DoubleSide }), [{ c: HATCH.center, n: [0, 0, 1], r: HATCH.r + 0.02 }]);
    const metal = new THREE.MeshStandardMaterial({ map: panelTex(f), color: "#d6d9de", roughness: 0.38, metalness: 0.75 });
    const metalDark = new THREE.MeshStandardMaterial({ color: "#7d838c", roughness: 0.45, metalness: 0.7 });
    const white = new THREE.MeshStandardMaterial({ color: "#eceae4", roughness: 0.7 });
    const gold = new THREE.MeshStandardMaterial({ map: goldTex(f), color: "#ffffff", roughness: 0.3, metalness: 0.85 });
    const yellow = new THREE.MeshStandardMaterial({ color: "#f2b822", roughness: 0.5 });
    const ct = cellTex(f).clone(); ct.needsUpdate = true; ct.repeat.set((WING.w / 2 - 0.35) / 2.9, WING.len / 2.9);
    const cells = new THREE.MeshStandardMaterial({ map: ct, roughness: 0.3, metalness: 0.35, color: "#ffffff" });
    const wingBack = new THREE.MeshStandardMaterial({ color: "#d8d4c8", roughness: 0.8 });
    const glass = new THREE.MeshPhysicalMaterial({ color: "#10161f", roughness: 0.05, metalness: 0, transmission: 0, transparent: true, opacity: 0.28, envMapIntensity: 1.4, depthWrite: false });
    const lampOn = new THREE.MeshStandardMaterial({ color: "#ffffff", emissive: "#fff3dc", emissiveIntensity: 5 });
    const num = new THREE.MeshBasicMaterial({ map: numberTex(HATCH.number, f), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const hatchIn = new THREE.MeshStandardMaterial({ color: "#b9bec6", roughness: 0.5, metalness: 0.5 });
    return { hull, airHull, cap, metal, metalDark, white, gold, yellow, cells, wingBack, glass, lampOn, num, hatchIn };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { Object.values(M).forEach((m) => { if ((m as THREE.MeshStandardMaterial).map && m === M.cells) (m as THREE.MeshStandardMaterial).map!.dispose(); m.dispose(); }); }, [M]);
  M.lampOn.emissiveIntensity = lamps ? 5 : 0;

  // ---------------- modules (axis x)
  const labLen = LAB.x1 - LAB.x0, nodeLen = NODE.x1 - NODE.x0, aftLen = AFT.x1 - AFT.x0;
  const mod = (x0: number, x1: number, r: number, key: string, mat: THREE.Material) => (
    <mesh key={key} geometry={geo(`hull:${key}`, () => hullCyl(r, x1 - x0, "x", key))} material={mat} position={[(x0 + x1) / 2, 0, 0]} castShadow receiveShadow />
  );
  const bandG = (r: number) => geo(`band:${r}`, () => { const g = new THREE.CylinderGeometry(r + 0.05, r + 0.05, 0.16, 72, 1, false); g.rotateZ(Math.PI / 2); return g; });
  const bands: React.ReactNode[] = [];
  for (const [x0, x1, r] of [[LAB.x0, LAB.x1, LAB.r], [NODE.x0, NODE.x1, NODE.r], [AFT.x0, AFT.x1, AFT.r]] as [number, number, number][]) {
    bands.push(<mesh key={`b${x0}`} geometry={bandG(r)} material={M.metal} position={[x0 + 0.1, 0, 0]} castShadow receiveShadow />);
    bands.push(<mesh key={`c${x1}`} geometry={bandG(r)} material={M.metal} position={[x1 - 0.1, 0, 0]} castShadow receiveShadow />);
  }
  // end cone of the lab (+x) and of the aft module (-x)
  const cone = (r0: number, r1: number, len: number, key: string) => geo(`cone:${key}`, () => { const g = new THREE.CylinderGeometry(r1, r0, len, 72, 1, false); g.rotateZ(-Math.PI / 2); return g; });

  // ---------------- airlock (axis z) + end cap + hatch
  const airLen = AIR.zEnd - 1.4;
  const hatchA = -Math.min(1, Math.max(0, hatch)) * 105 * D2R;
  const hatchDoor = (
    <group position={HATCH.hinge} rotation={[0, hatchA, 0]}>
      <group position={[HATCH.r, 0, 0.0]}>
        <mesh geometry={geo("hatch:door", () => { const g = new THREE.CylinderGeometry(HATCH.r + 0.05, HATCH.r + 0.05, 0.07, 64); g.rotateX(Math.PI / 2); return g; })} material={M.white} position={[0, 0, 0.035]} castShadow receiveShadow />
        <mesh geometry={geo("hatch:in", () => { const g = new THREE.CircleGeometry(HATCH.r - 0.02, 48); g.rotateY(Math.PI); return g; })} material={M.hatchIn} position={[0, 0, -0.004]} />
        <mesh geometry={geo("hatch:rim", () => new THREE.TorusGeometry(HATCH.r + 0.02, 0.025, 10, 64))} material={M.metal} position={[0, 0, 0.075]} castShadow />
        <mesh geometry={geo("hatch:num", () => new THREE.PlaneGeometry(0.16, 0.16))} material={M.num} position={[0.3, 0.3, 0.0715]} />
        <mesh geometry={geo("hatch:handle", () => new THREE.TorusGeometry(0.11, 0.018, 8, 24, Math.PI))} material={M.yellow} position={[0.02, -0.05, 0.075]} rotation={[0, 0, Math.PI / 2]} castShadow />
        <mesh geometry={geo("hatch:hub", () => { const g = new THREE.CylinderGeometry(0.07, 0.07, 0.04, 24); g.rotateX(Math.PI / 2); return g; })} material={M.metalDark} position={[-0.12, 0, 0.09]} castShadow />
      </group>
      <mesh geometry={geo("hatch:hinge", () => new THREE.CylinderGeometry(0.035, 0.035, 0.5, 12))} material={M.metalDark} position={[0, 0, 0.03]} castShadow />
    </group>
  );

  // ---------------- truss: 4 longerons + bays of struts (instanced, static)
  const truss = useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    const mats: THREE.Matrix4[] = [];
    const h = TRUSS.size / 2, y = TRUSS.y, len = TRUSS.x1 - TRUSS.x0;
    const put = (a: THREE.Vector3, b: THREE.Vector3, t: number) => {
      const m = new THREE.Matrix4(), d = b.clone().sub(a), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize());
      m.compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(d.length(), t, t));
      mats.push(m);
    };
    const C = [[-h, -h], [-h, h], [h, h], [h, -h]];
    for (const [cy, cz] of C) put(new THREE.Vector3(TRUSS.x0, y + cy, cz), new THREE.Vector3(TRUSS.x1, y + cy, cz), 0.24);
    const bays = Math.round(len / TRUSS.size);
    for (let i = 0; i <= bays; i++) {
      const x = TRUSS.x0 + (i * len) / bays, x2 = TRUSS.x0 + ((i + 1) * len) / bays;
      for (let k = 0; k < 4; k++) {
        const [y0, z0] = C[k], [y1, z1] = C[(k + 1) % 4];
        put(new THREE.Vector3(x, y + y0, z0), new THREE.Vector3(x, y + y1, z1), 0.14);
        if (i < bays) put(new THREE.Vector3(x, y + (i % 2 ? y0 : y1), i % 2 ? z0 : z1), new THREE.Vector3(x2, y + (i % 2 ? y1 : y0), i % 2 ? z1 : z0), 0.11);
      }
    }
    const im = new THREE.InstancedMesh(box, M.metal, mats.length);
    mats.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceMatrix.needsUpdate = true; im.castShadow = true; im.receiveShadow = true;
    im.computeBoundingSphere();
    return im;
  }, [M]);
  useEffect(() => () => { truss.geometry.dispose(); truss.dispose(); }, [truss]);

  // ---------------- solar wings (two blankets either side of a mast, up and down from the truss), radiators
  const wingW = WING.w / 2 - 0.35;
  const panelG = geo("wing:panel", () => new THREE.BoxGeometry(wingW, WING.len, 0.04));
  const wingMats = [M.wingBack, M.wingBack, M.wingBack, M.wingBack, M.cells, M.wingBack];
  const wings: React.ReactNode[] = [];
  WINGS_X.forEach((x, i) => {
    for (const s of [1, -1]) {
      const y0 = TRUSS.y + s * (TRUSS.size / 2 + WING.gap), yc = y0 + s * (WING.len / 2 + 0.8);
      wings.push(
        <group key={`w${i}${s}`} position={[x, 0, 0]} rotation={[0, 24 * D2R, 0]}>
          <mesh geometry={geo("wing:box", () => new THREE.BoxGeometry(WING.w * 0.55, 1.5, 0.9))} material={M.gold} position={[0, y0 + s * 0.4, 0]} castShadow receiveShadow />
          <mesh geometry={geo("wing:tip", () => new THREE.BoxGeometry(WING.w * 0.92, 0.5, 0.5))} material={M.gold} position={[0, y0 + s * (WING.len + 1.6), 0]} castShadow receiveShadow />
          <mesh geometry={panelG} material={wingMats} position={[-(wingW / 2 + 0.3), yc, 0]} castShadow receiveShadow />
          <mesh geometry={panelG} material={wingMats} position={[wingW / 2 + 0.3, yc, 0]} castShadow receiveShadow />
          <mesh geometry={geo("wing:mast", () => new THREE.BoxGeometry(0.32, WING.len + 1.6, 0.32))} material={M.metal} position={[0, y0 + s * (WING.len / 2 + 1.0), 0]} castShadow receiveShadow />
        </group>,
      );
    }
    wings.push(<mesh key={`wb${i}`} geometry={geo("wing:base", () => new THREE.BoxGeometry(2.6, 3.0, 3.0))} material={M.metal} position={[x, TRUSS.y, 0]} castShadow receiveShadow />);
  });
  const radiators: React.ReactNode[] = [-9, 13].map((x) => (
    <group key={`r${x}`} position={[x, TRUSS.y - 1.2, -1.2]} rotation={[-20 * D2R, 0, 0]}>
      <mesh geometry={geo("rad:panel", () => new THREE.BoxGeometry(3.2, 0.06, 11))} material={M.white} position={[0, 0, -5.6]} castShadow receiveShadow />
      <mesh geometry={geo("rad:boom", () => new THREE.BoxGeometry(0.2, 0.2, 11.4))} material={M.metal} position={[0, 0.1, -5.6]} castShadow />
    </group>
  ));

  // ---------------- small stuff: pylons to the truss, hull boxes, antenna, floodlights, window, rails
  const rails: [V3, V3, V3][] = [
    [RAIL.a, RAIL.b, [-0.11, 0, 0]],
    [RAIL_TOP.a, RAIL_TOP.b, [0, 0, -0.11]],
    [[AIR.x - 1.36, 0.3, 2.75], [AIR.x - 1.36, 0.3, 5.25], [0.11, 0, 0]],
    [[0.5, 2.21, 0.6], [9.0, 2.21, 0.6], [0, -0.11, 0.0]],
    [[0.5, -0.6, 2.2], [3.2, -0.6, 2.2], [0, 0, -0.11]],
    [[6.6, -0.6, 2.2], [9.4, -0.6, 2.2], [0, 0, -0.11]],
    [[-7, 1.2, 2.06], [-2.6, 1.2, 2.06], [0, 0, -0.11]],
  ];
  const hullBoxes: [V3, V3, THREE.Material][] = detail ? [
    [[1.2, 1.3, 1.75], [0.9, 0.5, 0.5], M.gold], [[8.6, -1.4, 1.6], [0.7, 0.6, 0.5], M.white], [[-4.5, -1.5, 1.7], [1.0, 0.5, 0.5], M.gold],
    [[-12, 1.4, 1.5], [1.2, 0.6, 0.5], M.white], [[9.0, 1.5, -1.4], [0.8, 0.5, 0.5], M.gold], [[-10, -1.2, 1.55], [0.8, 0.5, 0.6], M.metal],
  ] : [];
  return (
    <group>
      {mod(LAB.x0, LAB.x1, LAB.r, "lab", M.hull)}
      {mod(NODE.x0, NODE.x1, NODE.r, "node", M.airHull)}
      {mod(AFT.x0, AFT.x1, AFT.r, "aft", M.airHull)}
      {bands}
      <mesh geometry={cone(LAB.r, 1.1, 1.3, "lab")} material={M.airHull} position={[LAB.x1 + 0.65, 0, 0]} castShadow receiveShadow />
      <mesh geometry={geo("labCap", () => { const g = new THREE.CircleGeometry(1.1, 48); g.rotateY(Math.PI / 2); return g; })} material={M.metal} position={[LAB.x1 + 1.3, 0, 0]} />
      <mesh geometry={geo("cone:aftR", () => cone(AFT.r, 1.0, 1.4, "aft").clone().rotateZ(Math.PI))} material={M.airHull} position={[AFT.x0 - 0.7, 0, 0]} castShadow receiveShadow />
      <mesh geometry={geo("aftCap", () => { const g = new THREE.CircleGeometry(1.0, 48); g.rotateY(-Math.PI / 2); return g; })} material={M.metal} position={[AFT.x0 - 1.4, 0, 0]} />
      {/* airlock */}
      <mesh geometry={geo("air:hull", () => hullCyl(AIR.rOut, airLen, "z", "air"))} material={M.airHull} position={[AIR.x, 0, 1.4 + airLen / 2]} castShadow receiveShadow />
      <mesh geometry={geo("air:band", () => { const g = new THREE.CylinderGeometry(AIR.rOut + 0.05, AIR.rOut + 0.05, 0.16, 64, 1, false); g.rotateX(Math.PI / 2); return g; })} material={M.metal} position={[AIR.x, 0, AIR.zEnd - 0.1]} castShadow receiveShadow />
      <mesh geometry={geo("air:cap", () => new THREE.CircleGeometry(AIR.rOut + 0.05, 64))} material={M.cap} position={[AIR.x, 0, AIR.zEnd + 0.002]} receiveShadow castShadow />
      <mesh geometry={geo("air:throat", () => { const g = new THREE.CylinderGeometry(HATCH.r + 0.02, HATCH.r + 0.02, AIR.zEnd - AIR.zOut + 0.02, 48, 1, true); g.rotateX(Math.PI / 2); return g; })} material={M.hatchIn} position={[AIR.x, 0, (AIR.zEnd + AIR.zOut) / 2]} />
      <mesh geometry={geo("air:rim", () => new THREE.TorusGeometry(HATCH.r + 0.04, 0.035, 10, 64))} material={M.metal} position={[AIR.x, 0, AIR.zEnd + 0.01]} castShadow receiveShadow />
      {hatchDoor}
      {/* floodlights by the hatch */}
      {[[-0.95, 0.75], [0.95, 0.75]].map(([dx, dy], i) => (
        <group key={`fl${i}`} position={[AIR.x + dx, dy, AIR.zEnd + 0.1]} rotation={[-0.3, dx * -0.3, 0]}>
          <mesh geometry={geo("fl:box", () => new THREE.BoxGeometry(0.22, 0.14, 0.14))} material={M.metalDark} castShadow />
          <mesh geometry={geo("fl:lens", () => new THREE.PlaneGeometry(0.17, 0.09))} material={M.lampOn} position={[0, 0, 0.071]} />
        </group>
      ))}
      {/* the lab window: frame, shaft, glass */}
      <mesh geometry={geo("win:frame", () => new THREE.TorusGeometry(WINDOW.r + 0.06, 0.05, 12, 48))} material={M.metal} position={[WINDOW.center[0], WINDOW.center[1], WINDOW.center[2] + 0.02]} castShadow receiveShadow />
      <mesh geometry={geo("win:shaft", () => { const g = new THREE.CylinderGeometry(WINDOW.r + 0.06, WINDOW.r + 0.06, LAB.r - LAB.half, 48, 1, true); g.rotateX(Math.PI / 2); return g; })} material={M.hatchIn} position={[WINDOW.center[0], WINDOW.center[1], (LAB.r + LAB.half) / 2]} />
      <mesh geometry={geo("win:glass", () => new THREE.CircleGeometry(WINDOW.r + 0.05, 48))} material={M.glass} position={[WINDOW.center[0], WINDOW.center[1], LAB.r - 0.06]} renderOrder={2} />
      {/* pylons, boxes, dish */}
      {far && [2.0, -4.5].map((x) => <mesh key={`py${x}`} geometry={geo("pylon", () => new THREE.BoxGeometry(0.7, TRUSS.y - TRUSS.size / 2 - 1.9, 0.7))} material={M.metal} position={[x, (TRUSS.y - TRUSS.size / 2 + 1.9) / 2, 0]} castShadow receiveShadow />)}
      {hullBoxes.map(([p, s, m], i) => <mesh key={`hb${i}`} geometry={geo(`hb${i}`, () => new THREE.BoxGeometry(...s))} material={m} position={p} castShadow receiveShadow />)}
      {detail && far ? <group position={[-5.0, 2.25, 0.0]}>
        <mesh geometry={geo("dish:boom", () => new THREE.CylinderGeometry(0.06, 0.06, 1.6, 10))} material={M.metal} position={[0, 0.8, 0]} castShadow />
        <mesh geometry={geo("dish", () => new THREE.SphereGeometry(0.75, 32, 12, 0, Math.PI * 2, 0, 0.9))} material={M.white} position={[0, 2.1, 0]} rotation={[0.9, 0, 0.3]} castShadow receiveShadow />
      </group> : null}
      {far ? <primitive object={truss} /> : null}
      {far ? wings : null}
      {far ? radiators : null}
      {rails.map(([a, b, n], i) => <Rail key={`rl${i}`} a={a} b={b} n={n} mat={M.yellow} post={M.metalDark} />)}
      {interior ? <Module /> : null}
      {(airlockInterior ?? hatch > 0) ? <Airlock hatch={hatch} lamp={lamp} pulse={pulse} thermos={thermos} /> : null}
    </group>
  );
};
