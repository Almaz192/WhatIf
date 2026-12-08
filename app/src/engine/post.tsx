// The post chain (template Bridge.tsx): ink (world only, own pass) -> lens blur pre + main (thin-lens DOF) ->
// [bloom (emissive only) + NEUTRAL tone map + grade] merged into one EffectPass, MSAA 4.
// Ink runs before the DOF so lines blur with what they belong to; bloom after the DOF so glows defocus with their
// source; the grade is display-referred, so it comes after tone mapping. Pixel-sized parameters are given at
// 1080x1920 and scale with the output height (stills at 0.5 and the 1440x2560 final match).
// Bloom threshold is 2.0 HDR: cards and labels (untoned, <= ~1.7) never glow; emissives must be >= ~3 to bloom.
import React, { useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { getInputProps, useCurrentFrame } from "remotion";
import { useFrame, useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, InkOptions, NOINK } from "./ink";
import { LensBlur } from "./lensblur";
import { GradeEffect, GradeParams } from "./grade";
import { GRADES, LookName } from "./looks";
import { StageCtx } from "./context";
import { VhsEffect, VhsOptions, readVhsTune, resolveVhs } from "./vhs";
import { ssaaFactor } from "./antiflicker";

/** a preset name, explicit params, or a blend between two presets (t 0..1), e.g. during a time-of-day change */
export type GradeArg = LookName | GradeParams | { from: LookName | GradeParams; to: LookName | GradeParams; t: number };

export type PostProps = {
  focusDist?: number;          // m along the view axis
  blur?: number;               // lens cInf: blur-disc radius in px (at 1080x1920) of things at infinity; 0 = sharp
  grade?: GradeArg;            // default "day"
  gradeAmount?: number;        // 0..1 (default 1)
  bloom?: number;              // bloom intensity (default 0.5)
  ink?: boolean | InkOptions;  // world outlines (default on); options are fixed per shot
  vhs?: boolean | VhsOptions;  // VHS tape pass after the grade (vhs.ts); default: the look's preset (vhs80s on, others off)
};

/** A/B switches for test stills only (inputProps `{ post: { ink: false, lens: false, ... } }`) */
type Toggles = { ink: boolean; lens: boolean; bloom: boolean; grade: boolean; vhs: boolean };
const toggles = (): Toggles => ({ ink: true, lens: true, bloom: true, grade: true, vhs: true, ...((getInputProps() as { post?: Partial<Toggles> }).post ?? {}) });

/** emissive-only bloom; its MIP chain always starts at 540x960-equivalent so the glow keeps its size at any scale */
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 2.0, luminanceSmoothing: 0.4, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const resolve = (g: LookName | GradeParams): GradeParams => (typeof g === "string" ? GRADES[g] : g);
const gradeKey = (g: GradeArg) => JSON.stringify(g);

export const Post: React.FC<PostProps> = ({ focusDist = 10, blur = 0, grade = "day", gradeAmount = 1, bloom = 0.5, ink = true, vhs }) => {
  const { camera, scene } = useThree();
  const st = useContext(StageCtx);           // null outside a <Stage> shot
  const frame = useCurrentFrame();
  const on = useMemo(toggles, []);
  const inkOn = on.ink && ink !== false;
  const inkOpts = typeof ink === "object" ? ink : undefined;
  const inkKey = JSON.stringify(inkOpts ?? {});
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera, inkOpts),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(GRADES.day),
    vhs: new VhsEffect(),
    last: { grade: "" },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [camera, scene, inkKey]);
  camera.layers.enable(NOINK); // cards / labels must render even when the ink pass is off
  useEffect(() => () => { fx.ink.dispose(); fx.lens.dispose(); fx.bloom.dispose(); fx.tone.dispose(); fx.grade.dispose(); fx.vhs.dispose(); }, [fx]);
  // camera near/far may change every frame (IslandWorld moves the near plane during a dive): postprocessing's EffectPass
  // copies them into its depth uniforms only when it is built, so the DOF then reads wrong depths and blurs everything
  // (Onoda shot 1, 2026-11-29). Refresh them on every frame, before the composer renders (its priority is 1).
  const composerRef = useRef<{ passes?: { fullscreenMaterial?: { copyCameraSettings?: (c: THREE.Camera) => void } }[] } | null>(null);
  useFrame(() => { for (const p of composerRef.current?.passes ?? []) p.fullscreenMaterial?.copyCameraSettings?.(camera); }, 0.5);
  const vhsOpts = on.vhs ? resolveVhs(vhs, readVhsTune(scene, st?.shotId), st?.look) : null;
  const vhsOn = vhsOpts !== null;   // keep it fixed per shot (switching it adds / removes a pass)
  const chain = useMemo(() => {
    const kids: React.ReactElement[] = [];
    if (inkOn) kids.push(<primitive key="ink" object={fx.ink} dispose={null} />);
    if (on.lens) kids.push(<primitive key="pre" object={fx.lens.pre} dispose={null} />, <primitive key="lens" object={fx.lens.main} dispose={null} />);
    if (on.bloom) kids.push(<primitive key="bloom" object={fx.bloom} dispose={null} />);
    kids.push(<primitive key="tone" object={fx.tone} dispose={null} />);
    if (on.grade) kids.push(<primitive key="grade" object={fx.grade} dispose={null} />);
    if (vhsOn) kids.push(<primitive key="vhs" object={fx.vhs} dispose={null} />);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    // MSAA 4 at native resolution; with supersampling (antiflicker.ts) 2 is enough (2x2 shaded x 2 coverage samples)
    return <EffectComposer ref={composerRef as any} multisampling={ssaaFactor() >= 2 ? 2 : 4}>{kids}</EffectComposer>;
  }, [fx, on, inkOn, vhsOn]);

  // per-frame values
  fx.lens.focus = Math.max(0.3, focusDist);
  fx.lens.cInf = Math.max(0, blur);
  fx.bloom.intensity = bloom;
  const k = gradeKey(grade);
  if (fx.last.grade !== k) {
    if (typeof grade === "object" && "t" in grade) fx.grade.set(resolve(grade.from), resolve(grade.to), grade.t);
    else fx.grade.set(resolve(grade as LookName | GradeParams));
    fx.last.grade = k;
  }
  fx.grade.amount = gradeAmount;
  if (vhsOpts) { fx.vhs.set(vhsOpts); fx.vhs.frame = st?.f ?? frame; }
  return chain;
};
