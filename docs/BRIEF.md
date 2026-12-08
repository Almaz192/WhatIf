# Brief for agents — What If channel

Vertical YouTube Shorts (1080×1920, 30 fps) titled "What if …?", rendered with three.js inside Remotion. Read
`<ROOT>\WhatIf\CLAUDE.md` and `docs/DECISIONS.md` first.

## Look
- PEOPLE: the "RETRO-MODERN" style (reference `<ROOT>\WhatIf\reference\retro.png`; 2D source code
  `<ROOT>\Generations\saved\retro-modern\styles\retro.js` + its `brush.js`, read-only) — NOT Ink & colour — built in 3D:
  angular mid-century forms, wedge noses, big ears, flat fill printed slightly OFFSET from the ink line (misregistration),
  HALFTONE-DOT shadows, a warm dark-brown brush ink outline with varying width, muted retro palette (rust, mustard,
  teal, olive, denim), slightly imperfect shapes, NO gloss, NO gradients. Must read clearly from behind and 3/4
  (third-person game camera).
- WORLD: realistic MACRO nature documentary — real textures (CC0 PBR: soil, sand, moss, rock, concrete, asphalt, bark,
  leaves), shallow depth of field, soft natural light, sand grains like boulders, grass blades like trees. No ink
  outlines on the world (engine ink pass off for world, or world on the NOINK layer).
- Creatures (ant, antlion, tardigrade, centipede): realistic-stylised macro creatures (believable shapes and
  textures, slightly simplified so they read on a phone; family-friendly — tense, never gory).

## App
- `<ROOT>\WhatIf\app` — Remotion 4 + three 0.175 + @react-three/fiber 9 + postprocessing. Engine `app/src/engine`
  (index.ts): `<Shots>/<Stage>` with camera keys (`camera.ts`), looks/grades (`looks.ts`, `post.tsx`: bloom, lens-blur
  DOF, grade, ink outline pass with `NOINK` layer), `LookRig`, assets `useGLB/usePBR/HDRI` (`assets.ts`), word-anchored
  timelines (`words.ts`). Worked examples: `<ROOT>\GlitchHistory\app\src\` (cast3d, world, videos/onoda — long continuous
  shots, the camera style the owner loves) and `<ROOT>\Generations\app\src\videos\` (read-only for you).
- `Root.tsx` is shared: add ONLY your import line and your one `<Composition …/>` line with the Edit tool.
- If `app/node_modules` is missing, wait for the install (log `<ROOT>\remotion-tmp\wi_npm.log`, done when it has "tsc exit").

## Render-safety rule
Anything the picture depends on (instance matrices, visibility, layers, materials, textures, env/fog) is set DURING
RENDER or at creation (`useMemo`), never in effects; async loads hold the frame with `delayRender`. Camera near/far may
change per frame (the engine refreshes the post passes each frame).

## Working rules
- Own only the files your task names. Downloads: CC0/public domain only (Poly Haven, ambientCG), 1K–2K textures; record
  each in `<ROOT>\WhatIf\assets\LICENSES.md`. Keep full-size render ≤ 1.5 s/frame.
- Check: `npx tsc --noEmit` clean in `<ROOT>\WhatIf\app`; half-size stills:
  `cd <ROOT>/WhatIf/app && source ../tools/env.sh && npx remotion bundle src/index.ts --out-dir $STUDIO_TMP/<tag>-bundle --log=error && npx remotion still $STUDIO_TMP/<tag>-bundle <CompId> <out.png> --frame=N --scale=0.5`
  (`--concurrency=1`). Look at your stills critically and iterate.
- Final report ≤ 20 lines: exports/API, still paths, render time per frame, gaps. Do not paste code.
