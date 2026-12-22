# Brief for agents — What If channel

Vertical YouTube Shorts (1080×1920, 30 fps) titled "What if …?", rendered with three.js inside Remotion.
**Read and follow `../Generations/docs/BUILD_RULES.md`** (scenes, geometry without glitches, camera, text, characters, sound; the sound agent needs §6 and §7).
This file is what differs on this channel and wins where they disagree: `lighting.ts` (`lit()`), `moves.ts`, `foliage.tsx`, `coplanar.sh`, `flicker.sh` exist only in Generations.
Here the same principles are done with `LookRig` + `looks.ts` (places and moods differ in light temperature; there are no "generation eras") and camera keys in
`camera.ts` (one motivated move per shot, background ≤ 8 px/frame); checks: `app/scripts/stopQA.mjs` (`docs/ENGINE_NOTES.md`). You don't need `DECISIONS.md` or `docs/archive/`: the video chat puts what matters for you into your task.

## Look
- PEOPLE: the "RETRO-MODERN" style — NOT Ink & colour — built in 3D. The live reference is the finished cast: `app/src/cast/You.tsx`,
  `people.tsx`, `face.ts`, `toon.ts` (the 2D sheet `reference/retro.png` exists only on the owner's computer; don't look for it elsewhere):
  angular mid-century forms, wedge noses, big ears, flat fill printed slightly OFFSET from the ink line (misregistration),
  small HALFTONE DOTS only at the shadow edge, a warm dark-brown brush ink outline with varying width, muted retro palette (rust, mustard,
  teal, olive, denim), slightly imperfect shapes, NO gloss, NO gradients. Must read clearly from the front and 3/4;
  show the face, don't keep the camera behind the hero.
- WORLD: realistic 3D at human scale — real CC0 PBR textures, believable light, life in the background. Macro (shallow depth of field, grass
  blades like trees) only when the story needs it. No ink
  outlines on the world (engine ink pass off for world, or world on the NOINK layer).
- Creatures (ant, antlion, tardigrade, centipede): realistic-stylised macro creatures (believable shapes and
  textures, slightly simplified so they read on a phone; family-friendly — tense, never gory).

## App
- `<ROOT>\WhatIf\app` — Remotion 4 + three 0.175 + @react-three/fiber 9 + postprocessing. Engine `app/src/engine`
  (index.ts): `<Shots>/<Stage>` with camera keys (`camera.ts`), looks/grades (`looks.ts`, `post.tsx`: bloom, lens-blur
  DOF, grade, ink outline pass with `NOINK` layer), `LookRig`, assets `useGLB/usePBR/HDRI` (`assets.ts`), word-anchored
  timelines (`words.ts`). Worked examples: `app/src/videos/midnight`, `vault`, `stoptime`; ready sets are listed in `docs/PACK.md`.
- `Root.tsx` is shared: add ONLY your import line and your one `<Composition …/>` line with the Edit tool.
- If `app/node_modules` is missing, wait for the install (log `<ROOT>\remotion-tmp\wi_npm.log`, done when it has "tsc exit").

## Render-safety rule
Anything the picture depends on (instance matrices, visibility, layers, materials, textures, env/fog) is set DURING
RENDER or at creation (`useMemo`), never in effects; async loads hold the frame with `delayRender`. Camera near/far may
change per frame (the engine refreshes the post passes each frame).

## Hero
- `src/cast/You.tsx`: sweatshirt without a hood, `noseInk: true` and `whites: true` for every person, serious face, both eyes open and blinking
  together; change the expression on a blink or within 2 frames (blended eyes give "double rings"). One HDRI per frame. Close-up hands only `src/world/usb/handC.tsx` (`HandC`). Passers-by are built from the same model. Feet touch the ground.
- Hard cuts only, no crossfades. Final render keeps supersampling ×2 (`docs/ENGINE_NOTES.md`).

## Working rules
- Own only the files your task names. Downloads: CC0/public domain only (Poly Haven, ambientCG), 1K–2K textures; record
  each in `<ROOT>\WhatIf\assets\LICENSES.md`. Keep full-size render ≤ 1.5 s/frame.
- Check: `npx tsc --noEmit` clean in `<ROOT>\WhatIf\app`; half-size stills:
  `cd <ROOT>/WhatIf/app && source ../tools/env.sh && npx remotion bundle src/index.ts --out-dir $STUDIO_TMP/<tag>-bundle --log=error && npx remotion still $STUDIO_TMP/<tag>-bundle <CompId> <out.png> --frame=N --scale=0.5`
  (`--concurrency=1`). Look at your stills critically and iterate.
- Final report ≤ 20 lines: exports/API, still paths, render time per frame, gaps. Do not paste code.
