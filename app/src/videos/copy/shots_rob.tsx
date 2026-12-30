// What If 20 "Copy Yourself" (agent R): the candy store (c1, c1b), the math class (c3), the sorry officer (c4), the ride home (c5).
import React from "react";
import * as THREE from "three";
import type { Shot } from "../../engine/Stage";
import { NOINK } from "../../engine/ink";
import { You, YouProps, YouSpec, youMats, youMouth } from "../../cast/You";
import { Avalanche, CandyStore, leverAt, MOUTH, MouthHeap, PillowOpen, Sack, StoreGlow, Trail, Wrapped } from "../../world/copy/candy";
import { Cage20, CAR20, CityRide, COP_AT, CopBits, DESK20, Dusk20, MathLight, MathRoom, HalfSweet, PeakedCap, PHOTO, PoliceCar20, SEATS20, WantedPhoto } from "../../world/copy/police";
import { CopyMan } from "../../world/copy/kit";
import { HandC, HideHands, pinchPose } from "../../world/usb/handC";
import { Toon } from "../../world/vault/props";
import { GuardKit, handM } from "../../world/vault/extras";
import { CAR16 } from "../../world/say/home";
import { HDRI } from "../../engine/assets";
import { LookRig } from "../../engine/rig";
import { Backdrop } from "../../world/usb/kitB";
import { memo } from "../../world/util";
import { Act, clamp01, D2R, exprs, FH, FIST, Grounded, gripPole, HAND, handPose, hnd, lerp, lerp3, liveOn, mixPose, move, mtx, placed, POINT, PoseDef, S, sh, ss, STAND, toW, tt, V3, v3, withHands, yawTo } from "./act";
import { COP, HERO, spec } from "./cast";
import { CUT, W } from "./timeline";

// ================================================================ people
/** Man with a brightness (gain), a hand mesh size and any extra props of <You> (cheeks, belly ...) */
const Lit: React.FC<{ s: YouSpec; a: Act; hands?: FH[]; seed?: number; gain?: number; tint?: number; res?: number; extra?: Partial<YouProps>; ground?: boolean }> = ({ s, a: a0, hands = [], seed = 8, gain = 1, tint = 0.25, res = 0.0015, extra, ground = true }) => {
  const k = s.height ?? 1, R = 0.474 * k, M0 = youMats(placed(s, a0)), H = hands.map((h) => { const q = new THREE.Vector3().setFromMatrixPosition(M0[h.side > 0 ? "shL" : "shR"]), w = new THREE.Vector3(...h.wrist), d = w.distanceTo(q); return d <= R ? h : { ...h, wrist: v3(q.add(w.sub(q).multiplyScalar(R / d))) }; });
  const a = H.length ? withHands(s, a0, H) : a0, M = youMats(placed(s, a)), you = <You {...placed(s, a)} {...extra} expr={a.expr} blink={a.blink} seed={seed} light={{ gain, tint }} />;
  return (<>{H.length ? <HideHands key={a.t} left={H.some((h) => h.side > 0)} right={H.some((h) => h.side < 0)}>{you}</HideHands> : you}
    {H.map((h, i) => { const m = handM(h), q = new THREE.Vector3().setFromMatrixPosition(M[h.side > 0 ? "elL" : "elR"]).applyMatrix4(m.clone().invert()).normalize(); return <HandC key={i} matrix={m} pose={h.pose} skin={s.skin} side={h.side} fore={[q.x, q.y, -h.side * q.z]} gain={gain} tint={tint} res={res} />; })}
    {ground ? <Grounded s={s} a={a} /> : null}</>);
};
const mixH = (a: FH, b: FH, t: number): FH => (t <= 0 ? a : t >= 1 ? b : { side: a.side, wrist: lerp3(a.wrist, b.wrist, t), dir: lerp3(a.dir, b.dir, t), palm: lerp3(a.palm, b.palm, t), pose: mixPose(a.pose, b.pose, t), pole: lerp3(a.pole ?? [a.side * 0.9, 0.3, -0.2], b.pole ?? [b.side * 0.9, 0.3, -0.2], t), s: lerp(a.s ?? 1.2, b.s ?? 1.2, t) });
const ROBBER = spec({ mask: "#17151a" });

// ================================================================ c1: the lever, the avalanche
const C1: V3 = [0.43, 0, -0.5];
const c1 = sh("c1", CUT.c1, CUT.c1b, "interior", move(CUT.c1, CUT.c1b, [-0.62, 1.52, 1.62], [-0.5, 1.48, 1.48], [0.24, 1.2, -0.72], [0.24, 1.19, -0.72], 45, 44),
  ({ f }) => {
    const o = f - CUT.c1, k = ss(-3, 7, o), up = S(o * 0.55) * ss(6, 12, o), a: Act = { pose: liveOn({ ...STAND, root: [0, -0.03 + 0.022 * Math.abs(up), 0], hipL: [-12, 0, 7], knL: 16, ftL: -4, hipR: [6, 0, -6], knR: 10, ftR: -8, spine: [9 - 5 * ss(5, 11, o), 0, -5 + 2 * up], neck: [2, 0, 0], head: [-3, 0, 5 * up] } as Record<string, unknown>, f), t: tt(f), position: C1, rotationY: -50, look: [lerp(-16, 2, ss(9, 16, o)), lerp(4, -7, ss(4, 12, o)), 0], ...exprs(f, [[0, "wonder"], [CUT.c1 + 8, "laugh"]]), ...(o < 9 ? { blink: 0 } : {}) };
    const L = leverAt(k), hands = [gripPole(-1, L, [-1, 0, 0], [0, -0.85, -0.45], { pole: [-0.8, -0.2, -0.5] }), gripPole(1, [MOUTH.p[0] + 0.155, MOUTH.p[1] + 0.004, MOUTH.p[2] + 0.115], [0.55, 0, -0.8], [0, -1, 0], { pole: [0.9, -0.2, -0.2] })];
    return (<><StoreGlow target={[0.1, 1, -0.7]} /><CandyStore level={1 - 0.8 * ss(2, 36, o)} lever={k} /><PillowOpen fill={ss(3, 22, o)} /><MouthHeap h={ss(5, 20, o)} /><Avalanche t={o + 5} /><Lit s={ROBBER} a={a} hands={hands} /></>);
  }, { dof: { blur: 1.2, focus: [0.3, 1.3, -0.55] } });

// ================================================================ c1b: on tiptoe with a sack bigger than himself; the flashlight
const BEAM = CUT.c1b + 14, YB = -34;
const Flashlight: React.FC<{ on: number; to: V3 }> = ({ on, to }) => {
  const l = memo("cp20:beam", () => { const s = new THREE.SpotLight("#fff3cf", 0, 14, 0.2, 0.08, 0.9); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.camera.layers.enable(NOINK); s.shadow.camera.near = 0.5; s.shadow.camera.far = 12; s.shadow.bias = -0.0006; s.shadow.normalBias = 0.02; return s; });
  l.position.set(-2.3, 1.5, 3.5); l.target.position.set(...to); l.intensity = 44 * on; return <><primitive object={l} dispose={null} /><primitive object={l.target} dispose={null} /></>;
};
const c1b = sh("c1b", CUT.c1b, CUT.c3, "interior", move(CUT.c1b, CUT.c3, [-1.46, 1.32, 2.95], [-1.4, 1.3, 2.75], [-0.92, 1.0, 0.1], [-0.96, 1.02, 0.1], 47, 46),
  ({ f }) => {
    const o = f - CUT.c1b, w = clamp01(o / 14), go = 0.3 * (w - 0.12 * S(w * Math.PI * 2) / Math.PI), on = ss(BEAM - 1, BEAM + 1, f), wob = S((f - BEAM) * 0.9) * Math.exp(-Math.max(0, f - BEAM) / 9) * on, r = YB * D2R, p: V3 = [-0.93 + S(r) * go, 0, 0.12 + Math.cos(r) * go], lift = ss(0.05, 0.75, w);
    const pose: PoseDef = { root: [0.02, -0.015 + 0.02 * S(w * Math.PI), 0], pelvis: [4, 0, 2 * wob], spine: [15 - 3 * on, 0, 3 + 3 * wob], neck: [-3, 0, 0], head: [-7 - 3 * on, 0, 4 * on + 2 * wob], ikFR: { ankle: [-0.095, 0.165, 0.12 - go], toe: 40, yaw: 6 }, ikFL: { ankle: [0.13, lerp(0.2, 0.47, S(lift * 1.75)), lerp(-0.22, 0.3, lift)], toe: lerp(50, 30, lift), yaw: 10, pole: [0.5, 0.6, 1] } };
    const a: Act = { pose: liveOn(pose as Record<string, unknown>, f, 0.4), t: tt(f), position: p, rotationY: YB, look: [lerp(-14 + 22 * ss(0, 8, o), 6, on), lerp(-3, 3, on), 0], ...exprs(f, [[0, "tense"], [BEAM + 1, "shock"], [BEAM + 8, "forced"]]), ...(f >= BEAM - 1 && f < BEAM + 6 ? { blink: 0 } : {}) };
    const neck: V3 = [-0.2, 1.3, -0.1], sack = mtx(toW(a, [neck[0] + 0.012 * wob, neck[1] + 0.012 * S(o * 0.45) * (1 - on), neck[2]]), [0, r, 0]).multiply(mtx([0, 0, 0], [0.74, 0, 0.05 * wob + 0.03 * S(o * 0.45) * (1 - on)])), g = (q: V3): V3 => toW(a, q);
    const hands = [gripPole(-1, g([-0.185, 1.32, 0.0]), v3(new THREE.Vector3(...toW({ position: [0, 0, 0], rotationY: YB }, [0.1, 0.72, 0.68]))), toW({ position: [0, 0, 0], rotationY: YB }, [0.35, -0.6, -0.6]), { pole: [-0.9, -0.6, 0.35] }), hnd(a, 1, [0.035, 1.185, 0.235], [-0.8, 0.52, -0.2], [-0.1, -0.35, -1], FIST, { pole: [0.9, -0.7, 0.2] })];
    const gn = lerp(0.6, 1.06, on), drop = (t0: number, x: number): V3 => { const u = Math.max(0, (o - t0) / 30), q = toW(a, [x, 0.42, -0.85]); return [q[0], Math.max(0.026, 0.42 - 4.9 * u * u), q[2]]; };
    return (<><StoreGlow target={p} size={2} dim={0.5} keyDir={[-0.35, 0.95, 0.9]} keyI={0.5} keyColor={on > 0.5 ? "#fff0d0" : "#b9c4ff"} fillI={0.3} /><CandyStore level={0.2} lever={1} /><Flashlight on={on} to={[p[0] + 0.05, 1.02, p[2]]} />
      <Trail path={[[0.05, 0, -0.55], [0.35, 0, -0.2], [0.1, 0, 0.02], [-0.55, 0, -0.42]]} n={80} w={0.13} /><Trail path={[[-0.25, 0, -0.75], [0.6, 0, -0.55]]} n={70} w={0.24} seed={9} />{[2, 9].map((t0, i) => (o >= t0 ? <Wrapped key={i} matrix={mtx(drop(t0, -0.1 + 0.2 * i), [0.4 * o, o * 0.3, 0])} r={0.027} color={i ? "#39c46a" : "#ff4f7b"} /> : null))}
      <Sack matrix={sack} k={1.08} /><Lit s={ROBBER} a={a} hands={hands} gain={gn} tint={0.3} /></>);
  }, { dof: { blur: 1.4, focus: [-1.0, 1.2, 0.2] } });

// ================================================================ c3: thirty kids point at number one
const T3 = W.saw;
const KS = (o: Partial<YouSpec>) => spec({ kid: 0.25, height: 0.9, ...o });
const KIDS: YouSpec[] = [
  KS({ skin: "#8f5d3e", hair: "#1c1410", hairStyle: "curly", lashes: true, top: "sweat", hoodie: "#8a4fb0", jeans: "#3b4a63" }), KS({ skin: "#f3cfae", hair: "#c4602a", freckles: true, top: "tee", hoodie: "#3f8f5a", top2: "#fdf7ea", height: 0.93 }), KS({ skin: "#e6b48c", hair: "#2a1c18", hairStyle: "ponytail", lashes: true, top: "tee", hoodie: "#f3ead6", top2: "#d8433a" }),
  KS({ skin: "#6f4530", hair: "#15100e", hairStyle: "buzz", top: "sweat", hoodie: "#2f7fb0", height: 0.95 }), KS({ skin: "#f1c6a2", hair: "#e0b050", hairStyle: "long", lashes: true, top: "jacket", hoodie: "#d95a84", top2: "#fdf7ea" }), KS({ skin: "#c98c5d", hair: "#241a16", top: "tee", hoodie: "#7a4fa8", top2: "#ffffff", glasses: "#2b1e18" }), KS({ skin: "#f3cfae", hair: "#6b3f2a", hairStyle: "pigtails", lashes: true, freckles: true, top: "sweat", hoodie: "#5aa0c8", height: 0.86 }),
  KS({ skin: "#e6b48c", hair: "#1c1410", hairStyle: "beanie", accent: "#c8433a", top: "sweat", hoodie: "#5b6472" }), KS({ skin: "#8f5d3e", hair: "#241612", hairStyle: "bun", lashes: true, top: "tee", hoodie: "#e58a3a", top2: "#fdf7ea" }), KS({ skin: "#f1c6a2", hair: "#8a5a34", top: "tee", hoodie: "#c8433a", top2: "#ffffff", stripes: "#ffffff" }), KS({ skin: "#c98c5d", hair: "#1c1410", hairStyle: "long", lashes: true, top: "sweat", hoodie: "#2f8a83" }),
  KS({ skin: "#f3cfae", hair: "#d8a24a", hairStyle: "curly", top: "sweat", hoodie: "#4a5fa8", height: 0.94 }), KS({ skin: "#6f4530", hair: "#15100e", hairStyle: "ponytail", lashes: true, top: "jacket", hoodie: "#e0c24a", top2: "#ffffff", glasses: "#7a2438" }), KS({ skin: "#e6b48c", hair: "#3a2722", hairStyle: "cap", cap: "#3f8f5a", capHigh: true, top: "tee", hoodie: "#8d97a3", top2: "#ffffff" }),
];
const E0 = ["curious", "neutral", "wonder", "deadpan", "curious", "eyebrow", "worried"] as const, E1 = ["gasp", "curious", "wonder", "gasp", "munch", "smirk", "gasp", "eyebrow", "determined", "laugh"] as const;
const sitRoot = (k: number) => (DESK20.seat + 0.075) / k - 0.86;
const N1HEAD: V3 = [SEATS20[0][0], 1.02, SEATS20[0][1] + 0.05];
const Pupil: React.FC<{ i: number; f: number }> = ({ i, f }) => {
  const s = KIDS[(i * 5 + (i > 14 ? 1 : 0)) % KIDS.length], k = s.height ?? 1, [x, z] = SEATS20[i], p: V3 = [x, 0, z], j = (i * 7) % 5, t = ss(T3 - 4 + (j % 3) * 0.6, T3 + 4 + (j % 3) * 0.6, f), pt = ss(T3 - 2 + (j % 3) * 0.6, T3 + 5 + (j % 3) * 0.6, f);
  const lim = (v: number, m: number) => Math.max(-m, Math.min(m, v)), y0 = yawTo(p, COP_AT), y1 = yawTo(p, N1HEAD), split = (y: number) => { const b = lim(y * 0.45, 48); return [b, lim(y - b, 66)]; }, [b0, h0] = split(lim(y0, 118)), [b1, h1] = split(y1), over = -7 * S(clamp01((f - T3 + 4) / 14) * Math.PI) * Math.sign(b0 - b1 || 1) * 0.5;
  const tw = lerp(b0, b1, t) + over, side: 1 | -1 = N1HEAD[0] - x > 0.05 ? 1 : N1HEAD[0] - x < -0.05 ? -1 : i % 2 ? 1 : -1, r = tw * D2R;
  const a: Act = { pose: liveOn({ root: [0, sitRoot(k), 0], pelvis: [0, 0, 0], spine: [3 + 5 * pt, tw, 0], neck: [0, 0, 0], head: [0, 0, ((i * 5) % 7 - 3) * 1.6], ikFL: { ankle: [0.1, 0.085, 0.36], yaw: 6 }, ikFR: { ankle: [-0.1, 0.085, 0.33 - 0.03 * (i % 3)], yaw: -6 }, shL: [-26, 0, 10], elL: -66, shR: [-26, 0, -10], elR: -66 } as Record<string, unknown>, f + i * 13, 0.7), t: tt(f) + i * 0.7, position: p, rotationY: 0, look: [lerp(h0, h1, t), lerp(z < COP_AT[2] ? 6 : 9, -3 - (i % 3) * 2, t), 0], ...exprs(f, [[0, E0[i % 7]], [T3 - 4 + (i % 3), E1[(i * 3) % 10]]]) };
  // the shoulder of the pointing arm, a straight arm, the finger a little downward
  const sh0: V3 = [x + (Math.cos(r) * side * 0.165) * k, (0.86 + sitRoot(k) + 0.36) * k, z + (-S(r) * side * 0.165 + 0.02) * k], d = new THREE.Vector3(N1HEAD[0] - sh0[0], 0, N1HEAD[2] - sh0[2]).normalize(), near = i < 3, up = near ? 0.15 : 0.385 + 0.012 * (i % 3), jig = 0.012 * S(f * 0.8 + i) * pt;
  const wr: V3 = near ? [sh0[0] + side * 0.1 * k, sh0[1] + (up + jig) * k, sh0[2] + 0.24 * k] : [sh0[0] + side * (i === 5 ? 0.0 : 0.04) * k, sh0[1] + (up + jig) * k, sh0[2] + 0.13 * k], P1: FH = { side, wrist: wr, dir: near ? [side, -0.05, 0.25] : [side * 0.8, -0.1 - 0.08 * (i % 3), 0.42], palm: near ? [0.1 * side, -0.5, -0.85] : [0.1 * side, -0.55, -0.8], pose: POINT, pole: [side * 0.8, -0.6, 0], s: near ? 1.38 : 1.42 };
  const rest = (q: 1 | -1): FH => ({ side: q, wrist: [x + q * 0.15, DESK20.top + 0.045, z + 0.29], dir: [-q * 0.42, -0.08, 0.9], palm: [0, -1, -0.1], pose: HAND.rest, pole: [q * 0.95, 0.5, -0.4], s: 1.08 });
  return <Lit s={s} a={a} hands={[mixH(rest(side), P1, pt), rest(-side as 1 | -1)]} seed={11 + i * 3} res={0.0026} ground={false} />;
};
const HOLD = handPose({ index: [5, 8, 10], middle: [0, 8, 10], ring: [-5, 10, 12], pinky: [-10, 12, 14], thumb: [0.088, 0.045, 0.04] });
const c3 = sh("c3", CUT.c3, CUT.c4, "interior", move(CUT.c3, CUT.c4, [0.04, 2.1, 3.15], [0.0, 1.9, 2.42], [-0.04, 1.0, -0.9], [0.0, 1.0, -0.9], 46, 44),
  ({ f }) => {
    const t = ss(T3 + 3, T3 + 11, f), [x, z] = SEATS20[0], wave = S((f - T3) * 0.62), k = 1;
    const a: Act = { pose: liveOn({ root: [0, sitRoot(k), 0], spine: [lerp(9, 1, t), 0, lerp(0, -3, t)], neck: [lerp(6, 0, t), 0, 0], head: [0, 0, lerp(0, -4, t)], ikFL: { ankle: [0.1, 0.085, 0.36], yaw: 6 }, ikFR: { ankle: [-0.1, 0.085, 0.34], yaw: -6 }, shL: [-26, 0, 10], elL: -66, shR: [-26, 0, -10], elR: -66 } as Record<string, unknown>, f, 0.7), t: tt(f), position: [x, 0, z], rotationY: 0, look: [lerp(-4, 5, t), lerp(-17, 5, t), 0], ...exprs(f, [[0, "neutral"], [T3 + 5, "wonder"], [T3 + 14, "smile"]]), ...(f > T3 + 5 && f < T3 + 13 ? { blink: 0 } : {}) };
    const up = hnd(a, 1, [0.315 + 0.018 * wave, 1.1, 0.3], [0.05 + 0.3 * wave, 1, 0.02], [0, 0.03, 1], HAND.open, { pole: [0.75, -0.75, 0.1], s: 1.2 }), dn: FH = { side: 1, wrist: [x + 0.17, DESK20.top + 0.046, z + 0.3], dir: [-0.45, -0.08, 0.9], palm: [0, -1, -0.1], pose: HAND.rest, pole: [0.95, 0.5, -0.4], s: 1.16 }, R: FH = { ...dn, side: -1, wrist: [x - 0.17, DESK20.top + 0.046, z + 0.3], dir: [0.45, -0.08, 0.9], pole: [-0.95, 0.5, -0.4] };
    const c: Act = { pose: liveOn({ ...STAND, spine: [2, 0, 0] } as Record<string, unknown>, f, 0.8), t: tt(f), position: COP_AT, rotationY: -8, look: [lerp(-2, -16, ss(T3 + 4, T3 + 14, f)), lerp(4, -9, ss(T3 + 4, T3 + 14, f)), 0], ...exprs(f, [[0, "grim"], [T3 + 8, "eyebrow"]]) }, K = COP.height ?? 1, C: V3 = [0, 1.1, 0.27], pm = mtx(toW(c, C, K), [-0.05, -8 * D2R, 0.03]);
    const ch = ([1, -1] as const).map((s) => hnd(c, s, [s * (PHOTO.w / 2 / K + 0.045), C[1] - 0.11, C[2] - 0.028], [-s * 0.8, 0.55, 0.06], [0, 0, 1], HOLD, { k: K, pole: [s * 0.95, -0.5, -0.2], s: 1.2 }));
    return (<><MathLight target={[-0.1, 0.8, -1.6]} /><MathRoom />{SEATS20.slice(1).map((_, i) => <Pupil key={i} i={i + 1} f={f} />)}
      <Lit s={COP} a={c} hands={ch} seed={22} /><GuardKit s={COP} a={withHands(COP, c, ch)} /><WantedPhoto matrix={pm} s={HERO} />
      <CopyMan n={1} f={f} a={a} hands={[mixH(dn, up, t), R]} props={false} /></>);
  }, { dof: { blur: 0.8, focus: [0, 1.1, -0.9] } });

// ================================================================ c4: "sorry": the cap on the chest, the candy from under the sweatshirt
const COPB: YouSpec = { ...COP, hairStyle: "short", noCowlick: true };
/** a candy that slips out at frame t0 at `from`, falls, hops twice and rolls away along dir (metres per second) */
const slip = (f: number, t0: number, from: V3, dir: [number, number], r: number, stop: number): THREE.Matrix4 | null => {
  if (f < t0) return null; const u = (f - t0) / 30, t1 = Math.sqrt((2 * (from[1] - r)) / 9.8), v = [1.25, 0.6]; let y = r, w = u - t1; if (w < 0) y = from[1] - 4.9 * u * u; else for (const q of v) { const T = (2 * q) / 9.8; if (w < T) { y = r + q * w - 4.9 * w * w; break; } w -= T; }
  const rl = stop - 0.55 * t1, d = u < t1 ? 0.55 * u : 0.55 * t1 + rl * (1 - (1 - clamp01((u - t1) / 0.6)) ** 2), ln = Math.hypot(...dir), p: V3 = [from[0] + (dir[0] / ln) * d, y, from[2] + (dir[1] / ln) * d]; return mtx(p, [0, Math.atan2(dir[0], dir[1]), 0]).multiply(mtx([0, 0, 0], [u < t1 ? 5 * u : 5 * t1 + (d - 0.55 * t1) / r, 0, u < t1 ? 1.1 * (1 - u / t1) : 0]));
};
const c4 = sh("c4", CUT.c4, CUT.c5, "sunset", move(CUT.c4, CUT.c5, [-0.14, 1.66, 3.3], [-0.1, 1.62, 3.12], [-0.08, 0.95, 0.1], [-0.07, 0.93, 0.1], 45, 45),
  ({ f }) => {
    const o = f - CUT.c4, nod = ss(0, 9, o), K = COPB.height ?? 1;
    const c: Act = { pose: liveOn({ ...STAND, spine: [8 + 7 * nod, 0, 0], neck: [12, 0, 0], head: [10 + 6 * nod, 0, -4] } as Record<string, unknown>, f, 0.8), t: tt(f), position: [-0.53, 0, 0.1], rotationY: 32, look: [6, -8, 0], ...exprs(f, [[0, "sad"]]), ...(o > 15 && o < 20 ? { blink: 1 } : {}) };
    const capC: V3 = [0, 1.0, 0.255], cm = mtx(toW(c, capC, K), [0, 32 * D2R, 0]).multiply(mtx([0, -0.03, 0], [0.22, 0, 0])), ch = ([1, -1] as const).map((s) => hnd(c, s, [s * 0.185, 0.975, 0.165], [-s * 0.22, 0.12, 1], [-s, 0.05, 0.05], handPose({ index: [4, 14, 18], middle: [0, 16, 20], ring: [-5, 20, 24], pinky: [-10, 24, 28], thumb: [0.078, 0.036, 0.062] }), { k: K, pole: [s * 0.9, -0.5, -0.2], s: 1.18 }));
    const peek = ss(17, 21, o) * (1 - ss(27, 31, o)), a: Act = { pose: liveOn({ ...STAND, spine: [2, 0, 1.5 * S(o / 7)], head: [0, 0, 6], shL: [2, 0, 9], shR: [2, 0, -9] } as Record<string, unknown>, f), t: tt(f), position: [0.335, 0, 0.5], rotationY: -16, look: [lerp(-8, -4, peek), lerp(7, -10, peek), 3], ...exprs(f, [[0, "worried"], [CUT.c4 + 18, "forced"], [CUT.c4 + 29, "worried"]]) };
    const H = ([1, -1] as const).map((s) => s > 0 ? hnd(a, s, [0.255, 0.785, 0.045], [-0.06, -1, 0.12], [-1, 0, 0.1], HAND.relaxed, { pole: [0.7, 0.2, -0.8] }) : hnd(a, s, [-0.1, 1.16, 0.205], [0.93, 0.3, -0.05], [0, 0, -1], HAND.relaxed, { pole: [-0.9, -0.7, 0.1] }));
    const h1 = slip(f, CUT.c4 + 2, toW(a, [-0.2, 0.8, 0.06]), [-0.52, -0.16], 0.038, 0.42), h2 = slip(f, CUT.c4 + 19, toW(a, [-0.2, 0.8, 0.09]), [-0.5, 0.18], 0.036, 0.5);
    return (<><Dusk20 target={[-0.1, 0.8, 0.1]} /><group position={CAR20.at} rotation={[0, CAR20.yaw, 0]}><PoliceCar20 f={f} door={68} glow={2.4} tint /></group>
      <Lit s={COPB} a={c} hands={ch} seed={22} gain={0.94} tint={0.4} /><CopBits s={COPB} a={withHands(COPB, c, ch)} /><PeakedCap m={cm} /><Lit s={HERO} a={a} hands={H} gain={1} tint={0.35} extra={{ belly: 0.55 }} />
      {h1 ? <Wrapped matrix={h1} r={0.038} color="#ffc22e" /> : null}{h2 ? <Wrapped matrix={h2} r={0.036} color="#39c46a" /> : null}</>);
  }, { dof: { blur: 2.2, focus: [0, 1.2, 0.4] } });

// ================================================================ c5: the ride home
const PIN = pinchPose({ thumb: [0.108, 0.05, 0.037], index: [0.121, 0.046, 0.024], middle: [0.116, 0.053, 0.012], ring: [-2, 58, 70], pinky: [-7, 62, 74] }), PINP: V3 = [0.116, 0.05, 0.026];
/** the hand whose finger tips hold the point p */
const pinchAt = (h: FH, p: V3): FH => { const q = new THREE.Vector3(...PINP).applyMatrix4(handM({ ...h, wrist: [0, 0, 0] })); return { ...h, wrist: [p[0] - q.x, p[1] - q.y, p[2] - q.z] }; };
const c5 = sh("c5", CUT.c5, CUT.k1, "night", move(CUT.c5, CUT.k1, [-0.24, 1.17, 0.36], [-0.21, 1.17, 0.3], [0.24, 1.03, -0.95], [0.25, 1.03, -0.95], 50, 50),
  ({ f }) => {
    const o = f - CUT.c5, chew = 0.5 + 0.5 * S(o * 0.75), lamp = 0.5 + 0.5 * S(o * 0.21 - 0.6), sway = S(o / 8);
    const a: Act = { pose: liveOn({ root: [0, 0.47 + 0.075 - 0.86, 0], pelvis: [-9, 0, 0], spine: [-4, 0, 1.6 * sway], neck: [4, 0, 0], head: [2.2 * chew - 1, 0, 5 + 1.5 * sway], ikFL: { ankle: [0.11, 0.32, 0.5], toe: 0 }, ikFR: { ankle: [-0.11, 0.32, 0.5], toe: 0 }, shL: [-10, 0, 9], elL: -50, shR: [-10, 0, -9], elR: -50 } as Record<string, unknown>, f, 0.8), t: tt(f), position: [0.33, 0, -0.84], rotationY: 0, look: [-9, 3, 0], ...exprs(f, [[0, "relieved"]]) };
    const mo = youMouth(placed(HERO, a)), eat = pinchAt({ side: -1, wrist: [0, 0, 0], dir: [0.62, 0.72, -0.05], palm: [0.5, -0.35, -0.8], pose: PIN, pole: [-0.9, -0.8, 0.1], s: 1.2 }, [mo.pos.x - 0.07, mo.pos.y - 0.05 - 0.05 * ss(4, 14, o) + 0.045 * ss(20, 32, o), mo.pos.z + 0.045 + 0.02 * ss(4, 14, o) - 0.015 * ss(20, 32, o)]), pk = eat;
    const g = lerp(1.0, 1.16, lamp), sq = new THREE.Vector3(...PINP).applyMatrix4(handM(pk)), sw = new THREE.Matrix4().compose(sq, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.62, 0.75, 0.22).normalize()), new THREE.Vector3(1.15, 1.15, 1.15)), SP = youMats(placed(HERO, a)).spine, chest = (p: V3, r: V3) => SP.clone().multiply(mtx(p, r)).multiply(mtx([0, 0, 0], [0, 0, 0], [1, 1, 0.3]));
    return (<><LookRig look="night" background={false} sunWorld={[lerp(0.45, -0.3, lamp), 0.16, 1]} target={[0.3, 1.1, -0.8]} shadowSize={1.1} keyColor="#ffcf96" keyI={0.6 + 1.5 * lamp} sky="#93a4e8" ground="#4a4468" fillI={1.0} /><Backdrop color="#141d40" /><HDRI path="last/home/small_empty_room_1_1k.hdr" intensity={0.26} />
      <CityRide f={f} /><pointLight position={[0.05, 1.3, -0.3]} color="#8fa4ff" intensity={1.1} distance={2.2} decay={1.2} /><pointLight position={[0.6, 1.25, -0.5]} color="#ffb765" intensity={1.1 * lamp} distance={1.8} decay={1.2} /><PoliceCar20 f={f} front={false} bar={false} /><Lit s={HERO} a={a} hands={[pk]} gain={g} tint={0.45} extra={{ cheeks: 1.5 + 0.35 * chew }} ground={false} /><HalfSweet matrix={sw} /><Wrapped matrix={chest([0.075, 0.13, 0.15], [-0.05, 0.25, 0.5])} r={0.027} color="#35c8ea" /><Wrapped matrix={chest([-0.02, 0.02, 0.158], [0, -0.1, -0.7])} r={0.027} color="#ff5fa8" /><Wrapped matrix={chest([0.1, -0.02, 0.15], [0, 0.3, 1.3])} r={0.026} color="#7ddb4a" /><Cage20 /></>);
  }, { dof: { blur: 3, focus: [0.33, 1.25, -0.75] } });

export const shots_rob = (): Shot[] => [c1, c1b, c3, c4, c5];
void CAR16; void mixPose;
