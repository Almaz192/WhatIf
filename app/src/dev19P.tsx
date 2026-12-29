// What If 19: dev root of agent P: the showcase of the books, the storm of pages, the big pages, the lace, the chef, the coat, the pizza. bash scripts/touchStills.sh P <out.jpg> <frame[:pos:look:fov]> ...
import React from "react";
import * as THREE from "three";
import { Composition, registerRoot } from "remotion";
import { makeTouch, WI_TOUCH_FRAMES } from "./videos/touch/makeTouch";
import { CHEF, HERO, MAN } from "./videos/touch/cast";
import { Act, exprs, handPose, HAND, hnd, liveOn, Man, move, mtx, PoseDef, sh, STAND, tt, V3 } from "./videos/touch/act";
import { youHead } from "./cast/You";
import { placed } from "./world/death/actB";
import { LookRig, RigProps } from "./engine/rig";
import { HDRI } from "./engine/assets";
import { NOINK } from "./engine/ink";
import { memo } from "./world/util";
import { std, canvasTex } from "./world/ten/motelKit";
import { Book, BOOK, BookKind, Page, PageStorm, PageTex, StormLight, stormKey } from "./world/touch/books";
import { ChefKit, Coat, Lace, Pizza, Plate, Slice } from "./world/touch/kit";
const TY = 0.76;
const Box: React.FC<{ p: V3; s: V3; c: string; r?: number }> = ({ p, s, c, r = 0.7 }) => <mesh position={p} castShadow receiveShadow layers={NOINK} material={memo(`d19p${c}${r}`, () => std(c, r))}><boxGeometry args={s} /></mesh>;
const floorT = () => canvasTex("d19pFloor", 512, 512, (g) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = 58 + ((i * 7 + j * 13) % 5) * 4; g.fillStyle = `rgb(${v + 22},${v},${v - 14})`; g.fillRect(i * 64, j * 64, 62, 62); } }, [6, 6]);
const Set: React.FC<{ rig?: RigProps; dim?: number; table?: boolean; desk?: V3 }> = ({ rig, dim = 0, table = true, desk = [0, 0, 0.42] }) => (<>
  <LookRig look="interior" shadowSize={2.4} keyI={2.6 - 1.2 * dim} fillI={0.6 - 0.34 * dim} keyColor="#ffd9a8" sky="#cdd3e6" ground="#6e5140" sunWorld={[-0.7, 0.9, 0.75]} target={[0, 0.9, 0]} bg="#1b2230" {...rig} />
  <HDRI path="inv/store/small_empty_room_1_1k.hdr" intensity={0.3 - 0.2 * dim} />
  <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow layers={NOINK} material={memo("d19pFl", () => std("#ffffff", 0.75, 0, { map: floorT() }))}><planeGeometry args={[9, 9]} /></mesh>
  <Box p={[0, 1.4, -1.7]} s={[7, 2.8, 0.1]} c="#4f6a6c" /><Box p={[0, 0.5, -1.62]} s={[7, 1, 0.08]} c="#5b3d2c" /><Box p={[1.25, 1.55, -1.63]} s={[0.6, 0.8, 0.05]} c="#c98f4a" /><Box p={[-1.3, 1.6, -1.63]} s={[0.7, 0.5, 0.05]} c="#a5483a" />
  {table ? <><Box p={[desk[0], TY - 0.02, desk[2]]} s={[1.3, 0.04, 0.62]} c="#8a5a36" r={0.5} />{[-0.6, 0.6].map((x) => <Box key={x} p={[desk[0] + x, TY / 2 - 0.02, desk[2]]} s={[0.05, TY - 0.05, 0.5]} c="#6d4427" />)}</> : null}
</>);
const sit: PoseDef = { root: [0, -0.215, -0.05], pelvis: [-4, 0, 0], spine: [10, 0, 0], neck: [2, 0, 0], head: [-4, 0, 0], hipL: [-61, 0, 8], knL: 65, ftL: 0, hipR: [-61, 0, -8], knR: 65, ftR: 0, shL: [-18, 0, 12], elL: -50, shR: [-18, 0, -12], elR: -50 };
const FLAT = handPose({ index: [6, 6, 8], middle: [1, 6, 8], ring: [-5, 7, 9], pinky: [-12, 9, 11], thumb: [0.075, 0.012, 0.075] });
const S0 = 0, D = 60, KINDS: BookKind[] = ["math", "karate", "diary", "dict", "note"], TEX: PageTex[] = ["italian", "names", "banks", "money", "tony"];
const v = (p: THREE.Vector3): V3 => [p.x, p.y, p.z];
const books = sh("p-books", S0, S0 + D, "interior", move(S0, S0 + D, [0, 1.5, 1.0], [0, 1.5, 1.0], [0, TY, 0.4], [0, TY, 0.4], 40), ({ f }) => <><Set rig={{ target: [0, TY, 0.4], shadowSize: 0.8 }} />{KINDS.map((k, i) => <Book key={k} kind={k} matrix={mtx([[-0.42, -0.16, 0.06, 0.27, 0.46][i], TY + 0.001, 0.42], [0, [0.1, -0.08, 0.06, -0.1, 0.12][i], 0])} glow={f >= S0 + 30 ? 1 : 0} />)}</>);
/** storm shots: seated (i 0..4) and standing (5..9), each 120 frames, the storm starts 10 frames in; frames 60.. = full */
const SL = 120, S1 = S0 + D;
const storms = KINDS.flatMap((k, i) => [false, true].map((stand) => { const a0 = S1 + (stand ? 5 + i : i) * SL, dz = stand ? 0.34 : 0.4, B: V3 = [-0.03, TY + (stand ? 0.0 : 0) + 0.001, dz];
  return sh(`p-storm${k}${stand}`, a0, a0 + SL, "interior", stand ? move(a0, a0 + SL, [0.5, 1.5, 2.75], [0.4, 1.48, 2.6], [0, 1.18, 0.1], [0, 1.18, 0.1], 42) : move(a0, a0 + SL, [0.55, 1.42, 1.9], [0.45, 1.4, 1.8], [0, 1.08, 0.15], [0, 1.08, 0.15], 44), ({ f }) => {
    const a: Act = { pose: liveOn((stand ? { ...STAND, spine: [14, 0, 0], head: [4, 0, 0] } : sit) as Record<string, unknown>, f, 1), t: tt(f), position: stand ? [0, 0, -0.1] : [0, 0, -0.12], rotationY: 0, look: [0, -4, 0], ...exprs(f, [[0, "neutral"], [a0 + 14, "wonder"]]) };
    const hands = [hnd(a, -1, [-0.1, TY + BOOK[k].t + 0.035, (stand ? 0.06 : 0.12) + dz - 0.08], [0.45, -0.12, 1], [0, -1, 0.05], FLAT, { pole: [-0.9, 0.3, -0.3] })], face = v(youHead(placed(HERO, a))), top: V3 = [B[0], B[1] + BOOK[k].t, B[2] + 0.02];
    return (<><Set desk={[0, 0, stand ? 0.4 : 0.42]} dim={0.8 * Math.min(1, Math.max(0, (f - a0 - 8) / 10))} rig={f > a0 + 10 ? stormKey(top, face) : undefined} /><Man s={HERO} a={a} hands={hands} /><Book kind={k} matrix={mtx(B, [0, 0.06, 0])} glow={Math.min(1, Math.max(0, (f - a0 - 8) / 8))} /><PageStorm kind={k} f={f} from={a0 + 10} book={top} center={face} /><StormLight f={f} from={a0 + 10} book={top} center={face} /></>); }, { dof: { blur: 9, focus: [0, 1.2, 0.05] } }); }));
const S2 = S1 + 10 * SL, pages = TEX.map((t, i) => sh(`p-page${t}`, S2 + i * 40, S2 + i * 40 + 40, "interior", move(S2, S2 + 40, [0, 1.3, 0.62], [0, 1.3, 0.62], [0, 1.3, 0], [0, 1.3, 0], 45), ({ f }) => <><Set table={false} rig={{ target: [0, 1.3, 0], shadowSize: 0.6 }} dim={0.5} /><Page tex={t} matrix={mtx([0, 1.3, 0], [0, 0, 0])} p={(f - S2 - i * 40) / 38} /></>));
const S3 = S2 + 200, W = (n: number) => S3 + n * 60;
const lace = sh("p-lace", W(0), W(1), "interior", move(W(0), W(1), [0.62, 0.34, 0.72], [0.62, 0.34, 0.72], [0.08, 0.12, 0.06], [0.08, 0.12, 0.06], 38), ({ f }) => { const u = Math.min(1, Math.max(0, (f - W(0) - 15) / 25)), a: Act = { pose: { ...STAND, hipL: [-34 * u, 0, 3], knL: 46 * u, ftL: -6 * u } as PoseDef, t: tt(f), position: [0, 0, 0], rotationY: 0 }; return <><Set table={false} rig={{ target: [0, 0.2, 0], shadowSize: 1 }} /><Man s={HERO} a={a} /><Lace s={HERO} a={a} /></>; });
const chef = sh("p-chef", W(1), W(2), "interior", move(W(1), W(2), [0.5, 1.35, 2.3], [0.5, 1.35, 2.3], [0, 1.08, 0], [0, 1.08, 0], 44), ({ f }) => { const a: Act = { pose: liveOn(STAND as Record<string, unknown>, f, 1), t: tt(f), position: [0, 0, 0], rotationY: 0, ...exprs(f, [[0, "neutral"]]) }; return <><Set table={false} /><Man s={CHEF} a={a} /><ChefKit s={CHEF} a={a} hat={f > W(1) + 30 ? 1 : 0} /></>; });
const coat = (id: string, n: number, pose: (t: number) => Act["pose"], yaw = 0) => sh(id, W(n), W(n + 1), "interior", move(W(n), W(n + 1), [0.9, 1.25, 3.1], [0.9, 1.25, 3.1], [0, 0.92, 0], [0, 0.92, 0], 40), ({ f }) => { const a: Act = { pose: pose(tt(f)), t: tt(f), position: [0, 0, 0], rotationY: yaw + (f % 60 >= 50 || f % 60 < 20 ? 180 : 0), ...exprs(f, [[0, "neutral"]]) }; return <><Set table={false} /><Man s={MAN} a={a} /><Coat s={MAN} a={a} sway={id === "p-walk" ? 1 : 0} /></>; });
const food = sh("p-food", W(4), W(5), "interior", move(W(4), W(5), [0.05, 1.5, 1.15], [0.05, 1.5, 1.15], [0, TY, 0.42], [0, TY, 0.42], 40), ({ f }) => <><Set rig={{ target: [0, TY, 0.4], shadowSize: 0.8 }} /><Pizza p={[-0.17, TY, 0.42]} gone={f > W(4) + 30 ? 3 : 0} yaw={0.3} /><Plate p={[0.42, TY, 0.4]} /><Slice matrix={mtx([0.2, TY + 0.2, 0.42], [0.1, 0.5, 0])} sag={1} /></>);
void HAND;
const Dev = makeTouch([books, ...storms, ...pages, lace, chef, coat("p-coat", 2, (t) => (t ? STAND : STAND)), coat("p-walk", 3, () => "walk"), food].sort((a, b) => a.from - b.from));
registerRoot(() => <Composition id="V" component={Dev} durationInFrames={WI_TOUCH_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: false, captions: false, titles: false }} />);
console.log("W19P", JSON.stringify({ S1, SL, S2, S3, total: WI_TOUCH_FRAMES }));
