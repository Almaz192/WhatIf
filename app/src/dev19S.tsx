// What If 19: dev root of the trattoria (agent S). Frames: 0 the hall | 100 seen from the street | 200 the reflection (doubles by mirrorZ) | 300 dim = 1 | 400 the door open | 500 the reflection with flip
import React from "react";
import { Composition, registerRoot } from "remotion";
import { makeTouch, WI_TOUCH_FRAMES } from "./videos/touch/makeTouch";
import { Act, liveOn, Man, sh, STAND, tt, V3 } from "./videos/touch/act";
import { HERO, MAN } from "./videos/touch/cast";
import { BackGlow, DoorReflection, Guests, mirrorZ, TR, Trattoria, TrattoriaProps } from "./world/touch/trattoria";
const SIT = { root: [0, -0.28, 0], spine: [6, 0, 0], hipL: [-84, 0, 7], knL: 82, ftL: 0, hipR: [-84, 0, -7], knR: 82, ftR: 0, shL: [-30, 0, 9], elL: -62, shR: [-30, 0, -9], elR: -62 };
const hero = (f: number, o: Partial<Act> = {}): Act => ({ pose: liveOn(SIT, f, 1), t: tt(f), position: [TR.seat[0], 0, TR.seat[2]], rotationY: 0, expr: "worried", ...o });
const man = (f: number, p: V3, yaw: number, o: Partial<Act> = {}): Act => ({ pose: liveOn(STAND as Record<string, unknown>, f, 1), t: tt(f), position: p, rotationY: yaw, expr: "deadpan", ...o });
const cam = [{ f: 0, pos: [1.2, 1.5, 2.8] as V3, look: [-0.4, 1.1, -1] as V3, fov: 55 }], one = (id: string, a: number, scene: (f: number) => React.ReactNode) => sh(id, a, a + 100, "interior", cam.map((k) => ({ ...k, f: a, cut: true })), ({ f }) => scene(f));
const AT: V3 = [1.45, 0, 2.15];
const Set: React.FC<TrattoriaProps & { m?: Act }> = ({ m, ...p }) => <><Trattoria {...p} /><Guests f={p.f} dim={p.dim} /><Man s={HERO} a={hero(p.f)} /><Man s={MAN} a={m ?? man(p.f, TR.visit, 180)} seed={5} />{p.outside ? null : <BackGlow p={[(m?.position ?? TR.visit)[0], 1.35, (m?.position ?? TR.visit)[2]]} c="#a9bcff" />}</>;
const shots = [
  one("hall", 0, (f) => <Set f={f} />), one("out", 100, (f) => <Set f={f} outside target={[0.9, 1, 1.6]} size={2.6} m={man(f, [1.55, 0, 2.72], 0)} />),
  one("mirror", 200, (f) => <><Set f={f} reflect target={[0.9, 1, 1.4]} size={2.6} m={man(f, AT, 0)} /><DoorReflection f={f}><Man s={HERO} a={hero(f, mirrorZ([TR.seat[0], 0, TR.seat[2]], 0))} /><Man s={MAN} a={man(f, ...(Object.values(mirrorZ(AT, 0)) as [V3, number]))} seed={5} /></DoorReflection></>),
  one("dim", 300, (f) => <Set f={f} dim={1} />), one("open", 400, (f) => <Set f={f} door={1} m={man(f, TR.exit, 0)} />),
  one("flip", 500, (f) => <><Set f={f} reflect m={man(f, AT, 0)} /><DoorReflection f={f} flip><Man s={HERO} a={hero(f)} /><Man s={MAN} a={man(f, AT, 0)} seed={5} /></DoorReflection></>),
];
shots.push(one("alone", 600, (f) => <><Trattoria f={f} /><Guests f={f} /><Man s={HERO} a={hero(f)} /></>), one("alone1", 700, (f) => <><Trattoria f={f} dim={1} /><Guests f={f} dim={1} /><Man s={HERO} a={hero(f)} /></>));
const V = makeTouch(shots);
registerRoot(() => <Composition id="V" component={V} durationInFrames={WI_TOUCH_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ voice: false, captions: false, titles: false }} />);
