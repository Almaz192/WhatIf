// What If 14, agent B: the small years. Shot 12 (the door jamb with height marks: a crawler, 5, 10), shot 13 (the list TEST / HAIRCUT / BUS),
// shot 14 (the test comes back with an A+, the first tick; a copy of the classroom idea seen from the teacher's side), shot 15 (the haircut, seen
// from the mirror). Metres, y up.
import React from "react";
import * as THREE from "three";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { NOINK } from "../../engine/ink";
import { Parts, V3, box, rbox, cyl, std, canvasTex, StaticParts, paperTex } from "../sleep/nightsKit";
import { Toon } from "../vault/props";
import { seatedK } from "../luck/kitB";
import { sh, W, CUT, P, Act, tt, liveOn, exprs, move, still, u01, lerp, lerp3, mtx, toW, Ex, STAND, SPLAY } from "../../videos/rewind/act";
import { HERO5, HERO10, BARBER } from "../../videos/rewind/cast";
import { EXTRAS } from "../../videos/luck/cast";
import { memo, rng } from "../util";
import { Pic, pinch, onHead, Clock } from "./b-util";

const e = (f: number, k: [number, Ex][]) => exprs(f, k);
const Light: React.FC<{ target: V3; sun?: V3; keyColor?: string; keyI?: number; sky?: string }> = ({ target, sun = [-0.45, 0.6, 0.7], keyColor = "#ffeccc", keyI = 1.7, sky = "#fff6ea" }) => (
  <>
    <LookRig look="interior" background={false} sunWorld={sun} target={target} shadowSize={3} keyColor={keyColor} keyI={keyI} sky={sky} ground="#a89478" fillI={1.0} />
    <HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.4} />
  </>
);

// ================================================================ the hallway with the marked door jamb (s12, s13)
const JX: [number, number] = [0.2, 0.42], JZ = -0.95;
const MARKS = [0.46, 0.57, 0.64, 0.73, 0.8, 0.9, 0.99, 1.07, 1.14, 1.25, 1.36];
function hallParts(): Parts {
  const P: Parts = {};
  box(P, "floor", [-2, 2], [-0.06, 0], [-2.55, 2.4], 1);
  box(P, "wall", [-2, -0.98], [0, 2.6], [-1.14, -1.0], 1); box(P, "wall", [-0.42, JX[0]], [0, 2.6], [-1.14, -1.0], 1);
  box(P, "wall", [-0.98, -0.42], [0, 0.92], [-1.14, -1.0], 1); box(P, "wall", [-0.98, -0.42], [1.78, 2.6], [-1.14, -1.0], 1);
  box(P, "wall", [1.3, 2], [0, 2.6], [-1.14, -1.0], 1); box(P, "wall", [JX[1], 1.3], [2.1, 2.6], [-1.14, -1.0], 1);
  // the room beyond the doorway
  box(P, "room", [-0.2, 2], [0, 2.6], [-2.6, -2.5], 1); box(P, "bed", [0.7, 1.5], [0, 0.42], [-2.3, -1.75], 1); box(P, "pillow", [0.75, 1.05], [0.42, 0.52], [-2.25, -1.85], 1);
  // the jamb (the marks are on it) and the far jamb and lintel
  box(P, "jamb", JX, [0, 2.1], [-1.16, JZ]); box(P, "jamb", [1.28, 1.42], [0, 2.1], [-1.16, -0.96]); box(P, "jamb", [JX[1] - 0.004, 1.284], [2.02, 2.16], [-1.155, -0.965]);
  MARKS.forEach((y, i) => box(P, i % 3 === 2 ? "markR" : i % 3 ? "markB" : "mark", [JX[0] + 0.02, JX[0] + 0.1 + 0.05 * (i % 2)], [y, y + 0.009], [JZ + 0.004, JZ + 0.008]));
  // the window frame, a skirting, a coat hook with a little rucksack
  const zf: [number, number] = [-1.05, -0.975];
  box(P, "jamb", [-1.03, -0.37], [0.86, 0.925], zf); box(P, "jamb", [-1.03, -0.37], [1.775, 1.83], zf); box(P, "jamb", [-1.025, -0.975], [0.923, 1.777], zf); box(P, "jamb", [-0.425, -0.375], [0.923, 1.777], zf); box(P, "jamb", [-0.715, -0.685], [0.921, 1.779], [-1.08, -1.02]);
  box(P, "jamb", [-2, -0.0], [0, 0.09], [-1.0, -0.975]);
  return P;
}
const hallM = () => memo("rb:hall:m", () => ({
  floor: std("#b98a5c", 0.6), wall: new THREE.MeshStandardMaterial({ map: paperTex("rbh", "#f6cf8a", "#fbdfa8", 9), roughness: 0.92 }), room: std("#a9d2e6", 0.9), bed: std("#d8604a", 0.9), pillow: std("#fbf7ee", 0.9),
  jamb: std("#fbf8f0", 0.5), mark: std("#4a3a30", 0.8), markR: std("#d8483a", 0.8), markB: std("#2f6fc0", 0.8),
} as Record<string, THREE.Material>));
const SKY = [["#ffb7a0", "#ffe2b0"], ["#6ab6f0", "#d8f0ff"], ["#f08a50", "#8a5a9a"]];
const winTex = (k: number) => canvasTex(`rb:hallwin${k}`, 128, 192, (g) => { const gr = g.createLinearGradient(0, 0, 0, 192); gr.addColorStop(0, SKY[k][0]); gr.addColorStop(1, SKY[k][1]); g.fillStyle = gr; g.fillRect(0, 0, 128, 192); g.fillStyle = "#fff6c0"; g.beginPath(); g.arc([30, 88, 100][k], [130, 40, 120][k], 15, 0, 7); g.fill(); g.fillStyle = "#4f8a46"; g.beginPath(); g.arc(18, 196, 46, 0, 7); g.arc(96, 204, 52, 0, 7); g.fill(); });
const Hall: React.FC<{ k: number }> = ({ k }) => (
  <group>
    <StaticParts id="rb:hall" build={hallParts} mats={hallM()} noCast={["floor", "wall", "room", "mark", "markR", "markB"]} />
    <Pic id={`hallwin${k}`} tex={() => winTex(k)} w={0.56} h={0.86} position={[-0.7, 1.35, -1.09]} />
    <Light target={[0, 0.8, -0.8]} keyColor={["#ffd9c0", "#fff6e0", "#ffb878"][k]} sun={[[-0.8, 0.4, 0.6], [-0.2, 0.8, 0.6], [-0.8, 0.35, 0.5]][k] as V3} />
  </group>
);
const AT: V3 = [-0.06, 0, -0.66];
const s12 = sh("s12", "interior", still(CUT.s12, [0.02, 0.92, 1.95], [0.06, 0.68, -0.8], 40),
  ({ f }) => {
    const five = W.all12, ten = W.all12 + 10, stage = f < five ? 0 : f < ten ? 1 : 2, since = stage === 1 ? f - five : stage === 2 ? f - ten : 99;
    const pop = since < 3 ? [1.12, 0.95, 1.02][since] : 1;
    let body: React.ReactNode;
    if (stage === 0) {
      const p = (f - CUT.s12) / 6, s = Math.sin(p), c = { ...HERO5, height: 0.56 };
      const a: Act = { pose: { ground: true, pelvis: [70, 0, 4 * s], spine: [10, 0, 0], neck: [-28, 0, 0], head: [-38, 0, 5 * s], hipL: [-78 - 10 * s, 0, 8], knL: 96 + 8 * s, hipR: [-78 + 10 * s, 0, -8], knR: 96 - 8 * s, ftL: 30, ftR: 30, shL: [-74 + 14 * s, 0, 10], elL: -6, shR: [-74 - 14 * s, 0, -10], elR: -6 }, t: tt(f), position: [lerp(-0.18, -0.08, u01(f, CUT.s12, five)), 0, -0.62], rotationY: 34, ...e(f, [[0, "tired"]]) };
      body = <P s={c} a={a} seed={8} ground={0} />;
    } else {
      const s = stage === 1 ? HERO5 : HERO10, sc = { ...s, height: (s.height ?? 1) * pop };
      const a: Act = { pose: liveOn({ ...STAND, head: [-2, 0, 0] }, f, 0.6), t: tt(f), position: AT, rotationY: 0, ...e(f, [[0, "tired"], [W.again - 2, "eyebrow"]]) };
      body = <P s={sc} a={a} seed={8} ground={0} />;
    }
    return (<><Hall k={stage} />{body}</>);
  });

// ---------------------------------------------------------------- the list
const listTex = (ticked: boolean) => () => canvasTex(`rb:list${ticked ? 1 : 0}`, 512, 700, (g) => {
  g.fillStyle = "#fffdf2"; g.fillRect(0, 0, 512, 700);
  g.strokeStyle = "#a8c8e8"; g.lineWidth = 4; for (let y = 90; y < 700; y += 70) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.fillStyle = "#e2704f"; g.fillRect(0, 0, 512, 58);
  g.textAlign = "left"; g.textBaseline = "middle";
  ["TEST", "HAIRCUT", "BUS"].forEach((t, i) => {
    const y = 190 + i * 190;
    g.strokeStyle = "#1c1a22"; g.lineWidth = 11; g.strokeRect(28, y - 40, 80, 80);
    g.fillStyle = "#1c1a22"; g.font = "900 90px 'Arial Black', Arial, sans-serif"; g.fillText(t, 128, y + 4, 366);
    if (ticked && i === 0) { g.strokeStyle = "#1f9a44"; g.lineWidth = 24; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(40, y - 4); g.lineTo(68, y + 30); g.lineTo(128, y - 62); g.stroke(); }
  });
});
const s13 = sh("s13", "interior", move(CUT.s13, CUT.s14, [0.0, 1.16, 1.06], [0.0, 1.15, 0.9], [0.0, 1.05, -0.6], [0.0, 1.06, -0.6], 43),
  ({ f }) => {
    const u = lerp(0.14, 1, u01(f, CUT.s13 + 7, CUT.s13 + 20)), PW = 0.29, PH = 0.39;
    const C: V3 = [0.12, 0.955, -0.42], top = C[1] + PH / 2, yc = top - (PH * u) / 2;
    const a: Act = { pose: liveOn({ ...STAND, spine: [0, 0, 0], head: [-2, 0, -5] }, f, 0.5), t: tt(f), position: [-0.15, 0, -0.72], rotationY: 8, look: [6, 0], ...e(f, [[0, "curious"], [CUT.s13 + 22, "determined"]]) };
    const hL = pinch({ side: -1, center: [C[0] - PW / 2 + 0.01, top - Math.min(PH * u - 0.02, 0.23), C[2]], up: [0.5, -0.87, 0], face: [0, 0, 1], size: [0.05, 0.05, 0.008], along: -0.012, pole: [-0.6, -0.8, 0.2] });
    const hR = pinch({ side: 1, center: [C[0] + PW / 2 - 0.008, top - 0.04, C[2]], up: [-1, 0, 0], face: [0, 0, 1], size: [0.05, 0.05, 0.008], along: -0.012, pole: [0.9, -0.5, 0.1] });
    return (<>
      <Hall k={1} />
      <P s={HERO10} a={a} hands={[hL, hR]} seed={8} />
      <group position={[C[0], yc, C[2]]} scale={[1, u, 1]}>
        <mesh position={[0, 0, -0.004]} material={memo("rb:sheetBack", () => std("#f0ead8", 0.85))} castShadow layers={NOINK}><boxGeometry args={[PW, PH, 0.004]} /></mesh>
        <Pic id="list0" tex={listTex(false)} w={PW} h={PH} position={[0, 0, 0.0008]} k={0.97} />
      </group>
      <mesh position={[C[0], top - PH * u - 0.008, C[2]]} rotation={[0, 0, Math.PI / 2]} scale={[1 - 0.75 * u01(f, CUT.s13 + 16, CUT.s13 + 20), 1, 1 - 0.75 * u01(f, CUT.s13 + 16, CUT.s13 + 20)]} material={memo("rb:roll", () => std("#f6f0dc", 0.8))} layers={NOINK} castShadow><cylinderGeometry args={[0.022, 0.022, PW + 0.012, 18]} /></mesh>
    </>);
  });

// ================================================================ s14: the test comes back: A+
const DESK = 0.64;
function classParts(): Parts {
  const P: Parts = {};
  box(P, "floor", [-2.4, 2.4], [-0.06, 0], [-2.6, 2.4], 1);
  box(P, "wall", [-2.4, 2.4], [0, 2.8], [-2.55, -2.4], 1);
  box(P, "dado", [-2.4, 2.4], [0, 0.75], [-2.4, -2.38]);
  box(P, "cork", [-0.95, 0.35], [1.0, 1.85], [-2.4, -2.37]);
  for (const [x, y] of [[-0.95, 0.97], [-0.95, 1.85]]) box(P, "wood", [x, 0.35], [y, y + 0.035], [-2.4, -2.355]);
  [["p1", -0.82, 1.38], ["p2", -0.44, 1.2], ["p3", -0.08, 1.42]].forEach(([k, x, y]) => box(P, k as string, [x as number, (x as number) + 0.3], [y as number, (y as number) + 0.34], [-2.37, -2.362]));
  // a shelf with books and a globe on the right
  box(P, "wood", [0.62, 1.55], [0, 0.95], [-2.4, -2.08]);
  for (let i = 0; i < 7; i++) rbox(P, `p${1 + (i % 3)}`, [0.72 + i * 0.075, 1.09 - 0.015 * (i % 3), -2.22], [0.055, 0.27 - 0.03 * (i % 3), 0.18], 0.008);
  cyl(P, "wood", [1.38, 0.95, -2.22], 0.08, 0.08, 0.03, 20);
  // the desks: his (in front) and one behind
  for (const [x, z] of [[0.02, -0.24], [-0.85, -1.6]]) { rbox(P, "desk", [x, DESK - 0.025, z], [0.92, 0.05, 0.52], 0.015); for (const sx of [-0.4, 0.4]) for (const sz of [-0.2, 0.2]) cyl(P, "metal", [x + sx, 0, z + sz], 0.022, 0.022, DESK - 0.05, 8); }
  // chairs
  for (const [x, z] of [[0.02, -0.68], [-0.85, -2.0]]) { rbox(P, "chair", [x, 0.37, z], [0.38, 0.05, 0.36], 0.015); rbox(P, "chair", [x, 0.68, z - 0.19], [0.36, 0.3, 0.035], 0.015); for (const sx of [-0.16, 0.16]) { cyl(P, "metal", [x + sx, 0, z - 0.19], 0.016, 0.016, 0.6, 8); cyl(P, "metal", [x + sx, 0, z + 0.14], 0.016, 0.016, 0.35, 8); } }
  return P;
}
const classM = () => memo("rb:class:m", () => ({
  floor: std("#9a7a62", 0.65), wall: std("#cfe6c8", 0.92), dado: std("#8fb49a", 0.8), cork: std("#c89a62", 0.95), wood: std("#9a6a40", 0.6), desk: std("#e0b070", 0.45), metal: std("#4a5468", 0.4, 0.5), chair: std("#3a7ac0", 0.6),
  p1: std("#e2704f", 0.85), p2: std("#f2c94c", 0.85), p3: std("#5e80d0", 0.85),
} as Record<string, THREE.Material>));
const testTex = () => canvasTex("rb:test", 400, 540, (g) => {
  g.fillStyle = "#fffdf6"; g.fillRect(0, 0, 400, 540);
  g.fillStyle = "#d8222c"; g.font = "900 230px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("A+", 196, 170);
  g.strokeStyle = "#d8222c"; g.lineWidth = 14; g.beginPath(); g.ellipse(200, 170, 178, 138, -0.08, 0, 7); g.stroke();
  g.fillStyle = "#8a8490"; for (let i = 0; i < 6; i++) g.fillRect(44, 350 + i * 30, 312 - (i % 3) * 60, 9);
});
const s14 = sh("s14", "interior", move(CUT.s14, CUT.s15, [0, 1.6, 1.02], [0, 1.57, 0.95], [0, 0.82, -0.43], [0, 0.82, -0.43], 41),
  ({ f }) => {
    const put = u01(f, CUT.s14, W.test), leave = u01(f, W.test + 4, W.test + 12), tick = f >= W.test + 15;
    const sheetP = lerp3([0.34, 0.98, -0.28], [0.15, DESK + 0.01, -0.3], put), listP: V3 = [-0.165, DESK + 0.01, -0.3];
    const reach = u01(f, W.test + 9, W.test + 14);
    const pen = lerp3([-0.16, DESK + 0.13, -0.28], f < W.test + 15 ? [-0.24, DESK + 0.035, -0.32] : lerp3([-0.24, DESK + 0.035, -0.32], [-0.2, DESK + 0.075, -0.37], u01(f, W.test + 15, W.test + 19)), reach);
    const a: Act = { pose: liveOn(seatedK(0.38, HERO10.height ?? 1, 6, { head: [-2, 0, 0], shL: [-4, 0, 14], elL: -28 }), f, 0.6), t: tt(f), position: [0.02, 0, -0.68], rotationY: 0, look: [0, lerp(-8, 0, u01(f, W.test + 14, W.test + 20))], ...e(f, [[0, "curious"], [W.test + 3, "smirk"]]) };
    const penUp: V3 = [-0.35, 0.8, 0.45];
    const ph = pinch({ side: -1, center: [pen[0] - 0.012, pen[1] + 0.035, pen[2] + 0.02], up: penUp, face: [0.2, 0.3, 1], size: [0.14, 0.014, 0.014], along: -0.02, pole: [-0.9, -0.4, -0.3] });
    const teacher: Act = { pose: liveOn({ ...STAND, spine: [18, 0, 0], head: [6, 0, 0] }, f, 0.6), t: tt(f), position: [0.72, 0, -0.62], rotationY: -42, look: [8, -6], ...e(f, [[0, "smile"]]) };
    const tc = lerp3(sheetP, [0.55, 0.9, -0.3], leave);
    const th = pinch({ side: -1, center: [tc[0] + 0.11, tc[1] + 0.012, tc[2] - 0.06], up: [-1, -0.15, 0.3], face: [0, 1, 0], size: [0.06, 0.06, 0.008], along: -0.02, pole: [0.6, -0.4, -0.8] });
    const sheet = (p: V3, id: string, tex: () => THREE.Texture, yaw: number) => (
      <group position={p} rotation={[-Math.PI / 2 + 0.0, 0, yaw]}>
        <mesh position={[0, 0, -0.0022]} material={memo("rb:sheetBack", () => std("#f0ead8", 0.85))} castShadow layers={NOINK}><boxGeometry args={[0.24, 0.33, 0.003]} /></mesh>
        <Pic id={id} tex={tex} w={0.24} h={0.33} position={[0, 0, 0.0008]} k={0.96} />
      </group>
    );
    return (<>
      <StaticParts id="rb:class" build={classParts} mats={classM()} noCast={["floor", "wall", "dado"]} />
      <Clock p={[0.62, 1.78, -2.37]} h={11} m={5} r={0.15} rim="#3a7ac0" />
      <Light target={[0, 0.8, -0.4]} />
      <P s={HERO10} a={a} hands={[ph]} seed={8} />
      <P s={EXTRAS.teacher} a={teacher} hands={[th]} seed={15} />
      {sheet(sheetP, "testA", testTex, lerp(-0.3, -0.06, put))}
      {sheet(listP, tick ? "list1" : "list0", listTex(tick), 0.08)}
      <group position={pen}>
        <mesh position={new THREE.Vector3(...penUp).normalize().multiplyScalar(0.075).toArray()} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...penUp).normalize())} material={memo("rb:pencil", () => std("#f2b81e", 0.5))} castShadow layers={NOINK}><cylinderGeometry args={[0.009, 0.009, 0.14, 8]} /></mesh>
        <mesh quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(...penUp).normalize())} position={[0, 0, 0]} material={memo("rb:lead", () => std("#2a2630", 0.6))} layers={NOINK}><coneGeometry args={[0.009, 0.022, 8]} /></mesh>
      </group>
    </>);
  });

// ================================================================ s15: the haircut, seen from the mirror
function barberParts(): Parts {
  const P: Parts = {};
  box(P, "floor", [-1.8, 1.8], [-0.06, 0], [-1.9, 2.2], 1);
  box(P, "wall", [-1.8, 1.8], [0, 2.8], [-1.75, -1.6], 1);
  box(P, "tile", [-1.8, 1.8], [0, 0.95], [-1.6, -1.585]);
  for (let x = -1.75; x < 1.8; x += 0.25) box(P, "grout", [x, x + 0.008], [0.02, 0.93], [-1.585, -1.58]);
  // a shelf with bottles and a towel
  box(P, "wood", [-0.95, -0.3], [1.38, 1.42], [-1.6, -1.42]);
  [["red", -0.86], ["blue", -0.73], ["mint", -0.6], ["red", -0.47]].forEach(([k, x], i) => { cyl(P, k as string, [x as number, 1.42, -1.51], 0.045, 0.045, 0.17 + 0.03 * (i % 2), 16); cyl(P, "white", [x as number, 1.59 + 0.03 * (i % 2), -1.51], 0.018, 0.018, 0.05, 10); });
  // the chair
  cyl(P, "chrome", [0, 0, -0.04], 0.2, 0.24, 0.05, 28); cyl(P, "chrome", [0, 0.05, -0.04], 0.05, 0.05, 0.42, 16);
  rbox(P, "seat", [0, 0.51, -0.04], [0.52, 0.1, 0.46], 0.035); rbox(P, "seat", [0, 0.86, -0.3], [0.46, 0.6, 0.1], 0.045);
  // the mirror frame at the edges of the view, and the counter under it with a comb and jars
  box(P, "frame", [-0.42, -0.355], [0.55, 2.1], [0.6, 0.63]); box(P, "frame", [0.355, 0.42], [0.55, 2.1], [0.6, 0.63]);
  box(P, "counter", [-0.6, 0.6], [0.66, 0.715], [0.55, 0.75]);
  cyl(P, "blue", [-0.2, 0.715, 0.63], 0.028, 0.028, 0.075, 16); cyl(P, "white", [0.19, 0.715, 0.62], 0.032, 0.032, 0.05, 16); rbox(P, "red", [0.06, 0.724, 0.66], [0.13, 0.014, 0.03], 0.004, 0.2);
  return P;
}
const barberM = () => memo("rb:barber:m", () => ({
  floor: std("#8a5a48", 0.5), wall: std("#f0b8a0", 0.92), tile: std("#e8f4f2", 0.3), grout: std("#9ab8b6", 0.6), wood: std("#8a5a34", 0.6), red: std("#d8483a", 0.3), blue: std("#3a7ad8", 0.3), mint: std("#5ab89a", 0.3), white: std("#f6f4ee", 0.4),
  chrome: std("#c8ccd4", 0.2, 0.9), seat: std("#a83a34", 0.5), frame: std("#8a5a34", 0.45), counter: std("#e8e4da", 0.35),
} as Record<string, THREE.Material>));
const poleTex = () => canvasTex("rb:pole", 256, 512, (g) => { g.fillStyle = "#fbf7ee"; g.fillRect(0, 0, 256, 512); for (let i = -8; i < 16; i++) { g.fillStyle = i % 2 ? "#d8383a" : "#2f62c0"; g.beginPath(); g.moveTo(0, i * 64); g.lineTo(256, i * 64 + 128); g.lineTo(256, i * 64 + 160); g.lineTo(0, i * 64 + 32); g.fill(); } });
const s15 = sh("s15", "interior", move(CUT.s15, CUT.s16, [0.03, 1.3, 1.98], [0.03, 1.3, 1.88], [0.03, 1.2, -0.2], [0.03, 1.2, -0.2], 41),
  ({ f }) => {
    const fixed = f >= W.haircut, since = f - W.haircut, bowl = since < 3;
    const s = bowl ? { ...HERO10, noCowlick: true } : HERO10;
    const a: Act = { pose: liveOn(seatedK(0.56, HERO10.height ?? 1, 0, { head: [0, 0, 0] }), f, 0.4), t: tt(f), position: [0, 0, -0.06], rotationY: 0, ...e(f, [[0, "ohno"], [W.haircut + 3, "relieved"]]) };
    const sn = Math.abs(Math.sin(f / 2.6));
    const bar: Act = { pose: liveOn({ ...STAND, spine: [8, 0, 0], head: [8, 0, 6] }, f, 0.6), t: tt(f), position: [0.4, 0, -0.55], rotationY: -14, look: [-6, -4], ...e(f, [[0, "smile"], [W.haircut + 4, "laugh"]]) };
    const sc: V3 = [0.085, 1.45 + 0.01 * Math.sin(f / 5), -0.08];
    const bh = pinch({ side: -1, center: sc, up: [-0.95, 0.2, 0.2], face: [0, 0, 1], size: [0.07, 0.035, 0.012], along: -0.02, pole: [-0.7, -0.6, -0.2] });
    const head = onHead(s, a);
    const capK = since < 0 ? 1 : [1.14, 0.8, 0.5][since] ?? 0;
    const top = new THREE.Vector3().setFromMatrixPosition(head);
    return (<>
      <StaticParts id="rb:barber" build={barberParts} mats={barberM()} noCast={["floor", "wall", "tile", "grout", "frame"]} />
      <mesh position={[0.56, 1.45, -1.52]} material={memo("rb:poleM", () => new THREE.MeshStandardMaterial({ map: poleTex(), roughness: 0.3 }))} layers={NOINK}><cylinderGeometry args={[0.07, 0.07, 0.62, 28]} /></mesh>
      {[1.13, 1.77].map((y) => <mesh key={y} position={[0.56, y, -1.52]} material={memo("rb:chromeM", () => std("#c8ccd4", 0.2, 0.9))} layers={NOINK}><sphereGeometry args={[0.085, 20, 14]} /></mesh>)}
      <Light target={[0, 1.0, -0.2]} sun={[0.35, 0.55, 0.75]} />
      <P s={BARBER} a={bar} hands={[bh]} seed={12} />
      <P s={s} a={a} seed={8} />
      {/* the cape: from the chin down over the chair */}
      <Toon geo={memo("rb:cape", () => new THREE.LatheGeometry([[0.001, 0.5], [0.36, 0.5], [0.33, 0.62], [0.24, 0.84], [0.17, 0.96], [0.1, 1.01], [0.075, 1.02]].map(([x, y]) => new THREE.Vector2(x, y)), 36))} color="#3f9ab0" matrix={mtx([0, 0, -0.04], [0, 0, 0], [1, 1, 0.78])} hull={0.9} seed={91} />
      <mesh position={[0, 1.008, -0.04]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.8, 1]} material={memo("rb:collar", () => std("#fbf7ee", 0.7))} layers={NOINK}><torusGeometry args={[0.096, 0.022, 10, 32]} /></mesh>
      {/* the bowl cut */}
      {capK > 0 ? (
        <Toon geo={memo("rb:bowlcut", () => new THREE.LatheGeometry([[0.001, 0], [0.19, -0.004], [0.226, 0], [0.229, 0.02], [0.222, 0.07], [0.203, 0.115], [0.172, 0.155], [0.13, 0.186], [0.08, 0.205], [0.001, 0.212]].map(([x, y]) => new THREE.Vector2(x, y)), 48))}
          color={HERO10.hair ?? "#2e1d16"} matrix={head.clone().multiply(mtx([0, 0.052, 0.002], [-0.13, 0, 0], [0.93 * capK, 1.08 * capK, 0.98 * capK]))} hull={0.9} seed={93} />
      ) : null}
      {/* the cut hair flies back up */}
      {(() => { const r = rng(64), m = memo("rb:tuft", () => std(HERO10.hair ?? "#2e1d16", 0.9)); return Array.from({ length: 26 }, (_, i) => {
        const from: V3 = [(r() - 0.5) * 0.6, 0.62 + r() * 0.35, 0.2 + r() * 0.18], d = r() * 4, ph = r() * 6, u = u01(f, W.haircut - 8 + d, W.haircut + 1 + d * 0.4);
        if (u >= 1) return null;
        const p = lerp3(from, [top.x + (r() - 0.5) * 0.2, top.y + 0.12 + r() * 0.08, top.z + (r() - 0.5) * 0.12], u);
        return <mesh key={i} position={[p[0] + 0.07 * Math.sin(u * 5 + ph) * (1 - u), p[1], p[2]]} rotation={[ph, u * 7 + i, ph * 2]} material={m} layers={NOINK}><torusGeometry args={[0.022, 0.0055, 6, 10, 2.4]} /></mesh>;
      }); })()}
      {/* the scissors */}
      <group position={[sc[0] - 0.05, sc[1] + 0.01, sc[2] + 0.012]}>
        {[1, -1].map((k) => <mesh key={k} rotation={[0, 0, k * 0.34 * sn]} material={memo("rb:chromeM", () => std("#c8ccd4", 0.2, 0.9))} position={[0, 0, k * 0.004]} layers={NOINK}><boxGeometry args={[0.13, 0.012, 0.006]} /></mesh>)}
      </group>
      {void fixed}
    </>);
  });

export const schoolShots = [s12, s13, s14, s15];
void cyl; void toW; void SPLAY;
