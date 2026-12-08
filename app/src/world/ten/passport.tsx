// What If 04 "Ten Million" (agent D): s4 "a new passport with a new name" - a made-up passport (no seals, no coats of
// arms, no country: a teal booklet, a wavy security print, "PASSPORT", his photo, the name DANIEL ROSS WEBB, a machine
// line), his small bathroom (white tiles, a frosted window behind him, a vessel sink, a foam can), a safety razor and the
// shaving foam on his jaw that each razor stroke takes away.
//   <Passport matrix photo />   the open booklet (data page below the spine, the inner cover above), 125 x 88 mm pages;
//                               local frame: spine along x at y = 0, pages face +z, the data page hangs to -y
//   usePassportPhoto()          his passport photo: a live view of a remote head (clean-shaven, buzz cut) on a pale wall
//   <PhotoHead />               that remote head + its wall (put it in the scene that uses usePassportPhoto)
//   <Bathroom />                the room (mirror wall z = 0 is NOT built: the shave is shot from the mirror)
//   <Razor m /> / <FoamCan />   props;  foamBlobs(), headSurf()  the foam on the head (head-centre space)
// Units: metres. Everything NOINK (no world ink). Render-safety: geometry, canvas maps and materials are memoised.
import React from "react";
import * as THREE from "three";
import { NOINK } from "../../engine/ink";
import { You } from "../../cast/You";
import { DIM } from "../../cast/rig";
import { heroAt } from "../../videos/tenmil/hero";
import { memo, rng } from "../util";
import { box, cvTex, cyl, cylAB, mergeParts, Parts, PartsMesh, rbox, spacedText, std, useDFonts, useLiveView, D_SANS, D_SERIF, V3, ss } from "./passportKit";

// ================================================================ the passport
export const PASS = { w: 0.125, h: 0.088, page: 0.0024, cover: 0.0009, open: 14 };  // open: degrees each half leans back
export const PASS_NAME = { surname: "WEBB", given: "DANIEL ROSS" };
const PX = 10;                                     // canvas px per mm
const guilloche = (g: CanvasRenderingContext2D, w: number, h: number, a: string, b: string, seed: number) => {
  const r = rng(seed);
  for (let k = 0; k < 46; k++) {
    g.strokeStyle = k % 2 ? a : b; g.lineWidth = 1.2; g.beginPath();
    const y0 = (k / 46) * h, amp = 8 + r() * 10, fr = 0.006 + r() * 0.004, ph = r() * 6;
    for (let x = 0; x <= w; x += 6) { const y = y0 + amp * Math.sin(x * fr + ph) + 4 * Math.sin(x * fr * 3.1 + ph * 2); x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  }
  // a rosette of loops (abstract, not an emblem)
  g.strokeStyle = b; g.lineWidth = 1;
  const cx = w * 0.72, cy = h * 0.6;
  for (let i = 0; i < 36; i++) { g.beginPath(); g.ellipse(cx, cy, 150, 52, (i * Math.PI) / 36, 0, Math.PI * 2); g.stroke(); }
};
/** the data page (photo window left, fields right, the machine-readable zone at the bottom) */
const dataPageTex = () => cvTex("pp:data", 125 * PX, 88 * PX, (g) => {
  const W = 125 * PX, H = 88 * PX;
  g.fillStyle = "#dcebe6"; g.fillRect(0, 0, W, H);
  guilloche(g, W, H, "rgba(50,130,135,0.3)", "rgba(200,110,80,0.22)", 3);
  g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(0, H - 19 * PX, W, 19 * PX);
  // header
  g.fillStyle = "#1f4f56"; g.font = `${7.2 * PX}px ${D_SERIF}`; g.textBaseline = "alphabetic";
  spacedText(g, "PASSPORT", 6 * PX, 11 * PX, 7.2 * PX, 0.12);
  g.font = `600 ${2.6 * PX}px ${D_SANS}`; g.fillStyle = "#3d6a70";
  spacedText(g, "TYPE  P", 92 * PX, 9.5 * PX, 2.6 * PX, 0.1);
  // photo frame
  g.strokeStyle = "rgba(31,79,86,0.55)"; g.lineWidth = 3; g.strokeRect(5.4 * PX, 15.4 * PX, 35.2 * PX, 45.2 * PX);
  // fields
  const field = (label: string, value: string, x: number, y: number, size = 5.0) => {
    g.font = `600 ${2.3 * PX}px ${D_SANS}`; g.fillStyle = "#4d7a7e"; spacedText(g, label, x * PX, y * PX, 2.3 * PX, 0.06);
    g.font = `800 ${size * PX}px ${D_SANS}`; g.fillStyle = "#16262a"; spacedText(g, value, x * PX, (y + size + 0.6) * PX, size * PX, 0.04);
  };
  field("SURNAME", PASS_NAME.surname, 46, 17.5, 6.2);
  field("GIVEN NAMES", PASS_NAME.given, 46, 30, 6.2);
  field("DATE OF BIRTH", "14 MAR 1994", 46, 43, 3.6);
  field("SEX", "M", 96, 43, 3.6);
  field("DATE OF ISSUE", "02 JUN 2025", 46, 52, 3.6);
  // signature scribble
  g.strokeStyle = "#20324a"; g.lineWidth = 3; g.beginPath();
  const r = rng(9);
  for (let i = 0; i <= 40; i++) { const x = 92 + i * 0.7, y = 56 + 2.2 * Math.sin(i * 0.9) + (r() - 0.5) * 1.2; i ? g.lineTo(x * PX, y * PX) : g.moveTo(x * PX, y * PX); }
  g.stroke();
  // machine-readable zone
  g.font = `700 ${3.5 * PX}px ${D_SANS}`; g.fillStyle = "#1a1d1e";
  spacedText(g, `P<<${PASS_NAME.surname}<<${PASS_NAME.given.replace(" ", "<")}<<<<<<<<<<<<<<<<`, 4 * PX, 76.5 * PX, 3.5 * PX, 0.2);
  spacedText(g, "X47390261<8XXX9403148M3506027<<<<<<<<<<<4", 4 * PX, 84 * PX, 3.5 * PX, 0.2);
});
/** the inner cover page above the spine: security print only */
const innerPageTex = () => cvTex("pp:inner", 125 * PX / 2, 88 * PX / 2, (g) => {
  const W = 125 * PX / 2, H = 88 * PX / 2;
  g.fillStyle = "#e6ece4"; g.fillRect(0, 0, W, H);
  g.save(); g.scale(0.5, 0.5); guilloche(g, W * 2, H * 2, "rgba(70,140,140,0.18)", "rgba(200,120,90,0.12)", 5); g.restore();
  g.fillStyle = "rgba(31,79,86,0.22)"; g.font = `${8 * PX / 2}px ${D_SERIF}`; g.textAlign = "center";
  g.fillText("~ ~ ~", W / 2, H * 0.55);
});
const passMats = () => memo("tenD:pp:mats", () => ({
  cover: std({ color: "#1c4a52", roughness: 0.7 }),
  edge: std({ color: "#efeadc", roughness: 0.9 }),
  data: std({ map: dataPageTex(), roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
  inner: std({ map: innerPageTex(), roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
}));
/** geometry of one half (hangs from the spine at y = 0 toward -y, faces +z) */
const halfGeo = () => memo("tenD:pp:half", () => {
  const P: Parts = {}, { w, h, page, cover } = PASS;
  rbox(P, "cover", [0, -h / 2 - 0.0005, -cover / 2], [w + 0.003, h + 0.002, cover], 0.003);
  box(P, "edge", [-w / 2, w / 2], [-h, 0], [0, page]);
  return mergeParts(P);
});
const pageGeo = () => memo("tenD:pp:face", () => { const g = new THREE.PlaneGeometry(PASS.w - 0.0006, PASS.h - 0.0006); g.translate(0, -PASS.h / 2, PASS.page + 0.0003); return g; });
const photoGeo = () => memo("tenD:pp:photo", () => { const g = new THREE.PlaneGeometry(0.035, 0.045); g.translate(-PASS.w / 2 + 0.0054 + 0.0176, -0.0154 - 0.0226, PASS.page + 0.0006); return g; });

/** the open passport at `matrix` (see the header for its frame); `photo` = usePassportPhoto() */
export const Passport: React.FC<{ matrix: THREE.Matrix4; photo: THREE.Texture | null; open?: number }> = ({ matrix, photo, open = PASS.open }) => {
  const fonts = useDFonts();
  if (!fonts) return null;
  const M = passMats(), H = halfGeo();
  const photoMat = memo("tenD:pp:photoMat", () => std({ roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  if (photoMat.map !== photo) { photoMat.map = photo; photoMat.needsUpdate = true; }
  const a = (open * Math.PI) / 180;
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      {/* the data page: hangs down from the spine, leaning back by `open` */}
      <group rotation={[-a, 0, 0]}>
        <PartsMesh geos={H} mats={M} />
        <mesh geometry={pageGeo()} material={M.data} layers={NOINK} receiveShadow />
        {photo ? <mesh geometry={photoGeo()} material={photoMat} layers={NOINK} receiveShadow /> : null}
      </group>
      {/* the inner cover: the same half turned up over the spine */}
      <group rotation={[a, 0, Math.PI]}>
        <PartsMesh geos={H} mats={M} />
        <mesh geometry={pageGeo()} material={M.inner} layers={NOINK} receiveShadow rotation={[0, 0, Math.PI]} position={[0, -PASS.h, 0]} />
      </group>
    </group>
  );
};

// ---------------------------------------------------------------- the passport photo (a live view of a remote head)
export const PHOTO_AT: V3 = [0, -40, 0];
// the new him (clean-shaven, the stage-1 tee and shirt) with his own dark hair, so the hair colour matches every shot
const PHOTO_SPEC = { ...heroAt(1, { cap: false, stubble: 0 }), hairStyle: "short" as const };
/** the remote "photo booth": his head on a pale wall, far below the set (only the photo camera sees it); he faces -z
 *  (the shave shot's key light comes from -z, the mirror side) */
export const PhotoHead: React.FC = () => (
  <group>
    <You spec={PHOTO_SPEC} headOnly position={PHOTO_AT} rotationY={180} expr="neutral" blink={0} t={0} breathe={false} shadows={false} seed={3} />
    <mesh position={[PHOTO_AT[0], PHOTO_AT[1], PHOTO_AT[2] + 0.45]} rotation={[0, Math.PI, 0]} layers={NOINK}>
      <planeGeometry args={[2, 2]} />
      <meshStandardMaterial color="#d9dfe0" roughness={1} />
    </mesh>
    <pointLight position={[PHOTO_AT[0] - 0.6, PHOTO_AT[1] + 0.5, PHOTO_AT[2] - 1.2]} intensity={6} distance={4} decay={2} color="#fff6ea" />
  </group>
);
export const usePassportPhoto = () =>
  useLiveView([140, 180], { pos: [PHOTO_AT[0], PHOTO_AT[1] - 0.02, PHOTO_AT[2] - 1.25], look: [PHOTO_AT[0], PHOTO_AT[1] - 0.03, PHOTO_AT[2]], fov: 23 });

// ================================================================ shaving: foam and razor
const HR = DIM.headR;
/** the analytic head surface (copy of cast/You.tsx headSurf: head-centre space), azimuth from the front, + = his left */
export function headSurf(az: number, el: number) {
  const dx = Math.cos(el) * Math.sin(az), dy = Math.sin(el), dz = Math.cos(el) * Math.cos(az), n = 2.7;
  const k = 1 / Math.pow(Math.abs(dx) ** n + Math.abs(dy) ** n + Math.abs(dz) ** n, 1 / n);
  const x = dx * k, y = dy * k, z = dz * k;
  const jaw = y < 0 ? 1 - 0.16 * (-y) ** 1.6 : 1 - 0.04 * y * y;
  return new THREE.Vector3(x * HR[0] * jaw, y * HR[1], z * HR[2] * (z < 0 ? 1.06 : 1) * (y < 0 ? 1 - 0.1 * y * y : 1));
}
export function elAtY(az: number, y: number) {
  let lo = -1.5, hi = 1.5;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (headSurf(az, m).y < y) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export const headNorm = (az: number, el: number) => {
  const e = 1e-3, a = headSurf(az + e, el).sub(headSurf(az - e, el)), b = headSurf(az, el + e).sub(headSurf(az, el - e));
  const n = new THREE.Vector3().crossVectors(a, b).normalize();
  return n.dot(headSurf(az, el)) < 0 ? n.negate() : n;
};
/** one foam blob on the head: head-centre space position, normal, size; `stroke` = which razor stroke removes it and
 *  `u` = where along that stroke (0..1) */
export type Blob = { p: THREE.Vector3; n: THREE.Vector3; s: number; stroke: number; u: number };
/** the foam left at the start of the shot: his right cheek (stroke 0, top to bottom) and the chin (stroke 1, right to left) */
export const foamBlobs = (): Blob[] => memo("tenD:foam", () => {
  const out: Blob[] = [], r = rng(21);
  for (let i = 0; i < 190; i++) {
    const az = -1.22 + r() * 0.82, y = -0.205 + r() * 0.17;            // right cheek (az < 0)
    if (y > -0.035 - 0.05 * ss(-0.55, -0.42, az)) continue;
    if (az > -0.5 && y > -0.135) continue;                             // keep clear of the mouth corner
    const el = elAtY(az, y);
    out.push({ p: headSurf(az, el), n: headNorm(az, el), s: 0.008 + r() * 0.007, stroke: 0, u: ss(-0.035, -0.2, y) });
  }
  for (let i = 0; i < 120; i++) {
    const az = -0.5 + r() * 0.95, y = -0.225 + r() * 0.085;             // chin and under it
    if (y > -0.138) continue;
    const el = elAtY(az, y);
    out.push({ p: headSurf(az, el), n: headNorm(az, el), s: 0.008 + r() * 0.006, stroke: 1, u: (az + 0.5) / 0.95 });
  }
  return out;
});
const foamGeo = () => memo("tenD:foam:geo", () => new THREE.IcosahedronGeometry(1, 2));
const foamMat = () => memo("tenD:foam:mat", () => std({ color: "#ffffff", roughness: 0.85, emissive: new THREE.Color("#d8dde0"), emissiveIntensity: 0.55 }));
/** the foam still on his face: `headM` = the head bone world matrix (youMats(p).head), `prog` = [stroke0, stroke1] 0..1 */
export const Foam: React.FC<{ headM: THREE.Matrix4; prog: [number, number] }> = ({ headM, prog }) => {
  const blobs = foamBlobs().filter((b) => b.u > prog[b.stroke] + 0.02);
  const im = React.useMemo(() => { const m = new THREE.InstancedMesh(foamGeo(), foamMat(), 320); m.layers.set(NOINK); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; return m; }, []);
  const base = new THREE.Matrix4().multiplyMatrices(headM, new THREE.Matrix4().makeTranslation(0, DIM.headC, 0));
  const q = new THREE.Quaternion(), m = new THREE.Matrix4(), up = new THREE.Vector3(0, 0, 1);
  blobs.forEach((b, i) => {
    q.setFromUnitVectors(up, b.n);
    const c = b.p.clone().addScaledVector(b.n, b.s * 0.35);
    m.compose(c, q, new THREE.Vector3(b.s, b.s, b.s * 0.5));
    im.setMatrixAt(i, m.premultiply(base));
  });
  im.count = blobs.length; im.instanceMatrix.needsUpdate = true;
  return <primitive object={im} dispose={null} />;
};
/** a point on the head surface (world) and its outward normal (world) */
export const headPoint = (headM: THREE.Matrix4, az: number, y: number, lift = 0) => {
  const el = elAtY(az, y), n = headNorm(az, el), p = headSurf(az, el).addScaledVector(n, lift).add(new THREE.Vector3(0, DIM.headC, 0));
  const nm = new THREE.Matrix3().getNormalMatrix(headM);
  return { p: p.applyMatrix4(headM), n: n.applyMatrix3(nm).normalize() };
};

const razorGeo = () => memo("tenD:razor", () => {
  const P: Parts = {};
  cylAB(P, "handle", [0, 0, 0], [0, -0.105, 0], 0.0065, 14);          // handle down from the head
  cylAB(P, "chrome", [0, 0.0, 0], [0, -0.012, 0], 0.008, 14);
  rbox(P, "chrome", [0, 0.006, 0.002], [0.042, 0.01, 0.014], 0.003);  // the head (across x), the blade faces +z
  box(P, "foam", [-0.019, 0.019], [0.0005, 0.0115], [0.0085, 0.0105]);
  return mergeParts(P);
});
const razorMats = () => memo("tenD:razor:mats", () => ({
  handle: std({ color: "#2f8a83", roughness: 0.45 }), chrome: std({ color: "#d8dde0", roughness: 0.2, metalness: 0.9 }), foam: std({ color: "#fbfbf6", roughness: 0.8 }),
}));
/** the razor: its head at the origin of `m`, the blade facing +z, the handle down -y */
export const Razor: React.FC<{ m: THREE.Matrix4; foam?: boolean }> = ({ m, foam = true }) => {
  const g = razorGeo(), M = razorMats();
  return <group matrixAutoUpdate={false} matrix={m}><PartsMesh geos={foam ? g : { handle: g.handle, chrome: g.chrome }} mats={M} /></group>;
};
/** razor pose: head at `p` on the skin (normal `n`), handle hanging toward `hand` */
export const razorMatrix = (p: THREE.Vector3, n: THREE.Vector3, hand: THREE.Vector3) => {
  const down = hand.clone().sub(p).normalize();               // handle direction (-y local)
  const zf = n.clone().addScaledVector(down, -n.dot(down)).normalize();   // blade faces the skin: +z = -n
  const y = down.clone().negate(), z = zf.clone().negate(), x = new THREE.Vector3().crossVectors(y, z).normalize();
  const m = new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y));
  m.setPosition(p.clone().addScaledVector(n, 0.012));
  return m;
};

// ================================================================ the bathroom
export const BATH = { x: [-1.05, 1.05] as [number, number], z: [0, 2.2] as [number, number], H: 2.45, counterY: 0.88, counterZ: 0.55, sink: [0, 0.27] as [number, number] };
const tileTex = () => cvTex("bath:tiles", 512, 512, (g) => {
  const r = rng(4);
  g.fillStyle = "#b9bdbb"; g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const v = 236 + Math.floor(r() * 10);
    g.fillStyle = `rgb(${v},${v + 1},${v - 2})`; g.fillRect(i * 128 + 3, j * 128 + 3, 122, 122);
    g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(i * 128 + 8, j * 128 + 6, 60, 4);
  }
}, { wrap: true });
const frostTex = () => cvTex("bath:frost", 128, 128, (g) => {
  const r = rng(6);
  g.fillStyle = "#eef3f4"; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) { const v = 220 + r() * 35; g.fillStyle = `rgba(${v},${v},${v + 4},0.5)`; g.fillRect(r() * 128, r() * 128, 2, 2); }
}, { wrap: true });
const bathMats = () => memo("tenD:bath:mats", () => {
  const tile = std({ map: tileTex(), roughness: 0.25, color: "#ffffff" });
  tile.map!.repeat.set(1, 1);
  return {
    tile, paint: std({ color: "#d9e2de", roughness: 0.9 }), ceil: std({ color: "#f1f0ea", roughness: 0.95 }),
    floor: std({ color: "#8e9a9c", roughness: 0.6 }),
    top: std({ color: "#eeece6", roughness: 0.3 }), cab: std({ color: "#7a5a3e", roughness: 0.65 }), knob: std({ color: "#c9ccce", roughness: 0.25, metalness: 0.9 }),
    sink: std({ color: "#fbfaf6", roughness: 0.15 }), chrome: std({ color: "#dfe3e6", roughness: 0.15, metalness: 0.95 }),
    frame: std({ color: "#f4f3ef", roughness: 0.5 }), frost: new THREE.MeshBasicMaterial({ map: frostTex(), color: new THREE.Color("#ffffff").multiplyScalar(2.3) }),
    towel: std({ color: "#d9a03c", roughness: 1 }), towel2: std({ color: "#2f8a83", roughness: 1 }),
    can: std({ color: "#f4f1ea", roughness: 0.35, metalness: 0.2 }), canBand: std({ color: "#2f6fa6", roughness: 0.4 }), canCap: std({ color: "#c84a3a", roughness: 0.4 }),
    cup: std({ color: "#e2704f", roughness: 0.5 }), brush: std({ color: "#5fa8d0", roughness: 0.5 }),
  } as Record<string, THREE.Material>;
});
const bathGeo = () => memo("tenD:bath:geo", () => {
  const P: Parts = {}, { x, z, H, counterY: cy, counterZ: cz } = BATH, T = 0.3;
  // floor / ceiling
  box(P, "floor", x, [-0.05, 0], [z[0] - 0.6, z[1]]);
  box(P, "ceil", x, [H, H + 0.05], [z[0] - 0.6, z[1]]);
  // back wall (behind him) with the frosted window x -0.15..0.65, y 1.25..2.05
  const wz = z[1], hole = [-0.15, 0.65, 1.25, 2.05];
  box(P, "tile", [x[0], hole[0]], [0, H], [wz, wz + 0.05], T);
  box(P, "tile", [hole[1], x[1]], [0, H], [wz, wz + 0.05], T);
  box(P, "tile", [hole[0], hole[1]], [0, hole[2]], [wz, wz + 0.05], T);
  box(P, "tile", [hole[0], hole[1]], [hole[3], H], [wz, wz + 0.05], T);
  // window frame + frosted pane (the daylight behind him)
  const fb = 0.05;
  box(P, "frame", [hole[0], hole[1]], [hole[2], hole[2] + fb], [wz - 0.02, wz + 0.04]);
  box(P, "frame", [hole[0], hole[1]], [hole[3] - fb, hole[3]], [wz - 0.02, wz + 0.04]);
  box(P, "frame", [hole[0], hole[0] + fb], [hole[2], hole[3]], [wz - 0.02, wz + 0.04]);
  box(P, "frame", [hole[1] - fb, hole[1]], [hole[2], hole[3]], [wz - 0.02, wz + 0.04]);
  box(P, "frame", [(hole[0] + hole[1]) / 2 - 0.02, (hole[0] + hole[1]) / 2 + 0.02], [hole[2], hole[3]], [wz - 0.01, wz + 0.03]);
  box(P, "frost", [hole[0] + fb, hole[1] - fb], [hole[2] + fb, hole[3] - fb], [wz + 0.012, wz + 0.016], 0.4);
  box(P, "frame", [hole[0] - 0.04, hole[1] + 0.04], [hole[2] - 0.03, hole[2]], [wz - 0.08, wz]);
  // side walls
  box(P, "tile", [x[0] - 0.05, x[0]], [0, H], [z[0] - 0.6, z[1]], T);
  box(P, "tile", [x[1], x[1] + 0.05], [0, H], [z[0] - 0.6, z[1]], T);
  // the vanity: cabinet, top, a vessel sink, the tap
  box(P, "cab", [-0.75, 0.75], [0.1, cy - 0.04], [z[0], cz - 0.02]);
  box(P, "floor", [-0.75, 0.75], [0, 0.1], [z[0], cz - 0.08]);
  box(P, "top", [-0.78, 0.78], [cy - 0.04, cy], [z[0], cz]);
  for (const sx of [-0.37, 0.37]) box(P, "cab", [sx - 0.355, sx + 0.355], [0.14, cy - 0.08], [cz - 0.02, cz - 0.005]);
  for (const sx of [-0.06, 0.06]) box(P, "knob", [sx - 0.008, sx + 0.008], [cy - 0.2, cy - 0.12], [cz - 0.005, cz + 0.015]);
  const bowl = new THREE.LatheGeometry([[0.0, 0.004], [0.1, 0.004], [0.17, 0.03], [0.2, 0.09], [0.205, 0.12], [0.19, 0.12], [0.185, 0.09], [0.16, 0.04], [0.1, 0.018], [0.0, 0.018]].map(([r, y]) => new THREE.Vector2(r, y)), 40);
  bowl.translate(BATH.sink[0], cy, BATH.sink[1]); addGeoSafe(P, "sink", bowl);
  cylAB(P, "chrome", [0, cy, 0.04], [0, cy + 0.3, 0.04], 0.016, 16);
  cylAB(P, "chrome", [0, cy + 0.3, 0.04], [0, cy + 0.27, 0.17], 0.013, 16);
  cylAB(P, "chrome", [0.0, cy + 0.2, 0.04], [0.0, cy + 0.2, 0.1], 0.008, 10);
  // a towel on a bar on the back wall (his right), a second on the side wall
  box(P, "chrome", [0.75, 1.0], [1.12, 1.135], [wz - 0.08, wz - 0.065]);
  box(P, "towel", [0.77, 0.98], [0.62, 1.15], [wz - 0.095, wz - 0.05]);
  box(P, "towel2", [x[0] + 0.01, x[0] + 0.06], [0.9, 1.35], [0.9, 1.3]);
  return mergeParts(P);
});
function addGeoSafe(P: Parts, k: string, g: THREE.BufferGeometry) {
  const o = g.index ? g.toNonIndexed() : g;
  for (const a of Object.keys(o.attributes)) if (!["position", "normal", "uv"].includes(a)) o.deleteAttribute(a);
  (P[k] ??= []).push(o);
}
const counterProps = () => memo("tenD:bath:props", () => {
  const P: Parts = {}, cy = BATH.counterY;
  // the foam can (blue band, red cap: no text) on his right, a cup with a toothbrush on his left
  cyl(P, "can", [0.5, 0.16], [cy, cy + 0.15], 0.033);
  cyl(P, "canBand", [0.5, 0.16], [cy + 0.06, cy + 0.1], 0.0335);
  cyl(P, "canCap", [0.5, 0.16], [cy + 0.15, cy + 0.19], 0.028);
  cyl(P, "cup", [-0.5, 0.14], [cy, cy + 0.1], 0.035, 0.04);
  cylAB(P, "brush", [-0.5, cy + 0.05, 0.14], [-0.485, cy + 0.2, 0.13], 0.005, 8);
  return mergeParts(P);
});
/** the bathroom set (lights are the shot's: a vanity lamp above the mirror, daylight through the frosted window) */
export const Bathroom: React.FC = () => (
  <>
    <PartsMesh geos={bathGeo()} mats={bathMats()} noCast={["frost", "ceil", "floor"]} />
    <PartsMesh geos={counterProps()} mats={bathMats()} />
  </>
);
/** the cool daylight from the frosted window (put it in the shot) */
export const WindowLight: React.FC = () => (
  <>
    <pointLight position={[0.25, 1.65, BATH.z[1] - 0.25]} color="#dfeeff" intensity={2.6} distance={3.2} decay={2} />
  </>
);
