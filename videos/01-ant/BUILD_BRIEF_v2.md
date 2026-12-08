# What If 01 "Ant" v2 — build brief for the shot agents (2026-11-30)

v1 was rejected by the owner. Read his feedback in `<ROOT>\WhatIf\docs\DECISIONS.md` (sections "Отзыв владельца на ролик
01" and "Мир v2") — every point there is a hard requirement. Then read: `<ROOT>\WhatIf\docs\BRIEF.md` (look, stack,
render-safety rule, stills command), `videos/01-ant/shotlist_v2.md` (THE storyboard, Russian — follow it),
`app/src/videos/ant2/timeline.ts` (T.at word anchors, SEG, TOTAL ≈ 1873 f).
- Cast API `app/src/cast/index.ts`: `<You>` (Retro-modern hero; poses incl. v2 reactions ohNo/gasp/flinch/amazed/
  laugh(t)/determined/hugSelf+shiver/scramble(t)/hide, `drink` with t 0..1 + water blob, leg IK contacts; exprs incl.
  gasp/ohno/laugh/determined), `<Ant sniff>`, `<Centipede>`, `<Person who>` / `<Dog>` / `<DogWalker>` (people from the
  hero model, any scale incl. ×350 giants), critters `Bee/Spider/Ladybug/AntLine` + `pathAt`. Sheets:
  `characters/sheets/v2_*.png` (look at them). NOTE: `world/giants.tsx` still has old block people — do NOT use
  `Giant/StreetGiants`; use `<Person>`/`<DogWalker>` scaled ×350.
- World API `app/src/world/index.ts`: `StreetZone` + `StreetSet` (real 3D street; `shrinkPath({ side: 1, end:
  SHRINK_SPOT })`, `SHRINK_LITTER`), `RainZone`/`Rain` (intensity/f0/fall/fill, splashes, puddles, `waterLevel`),
  `GrassZone`/`Lawn`/`DewLeaf`/`DEW`/`dewDropCenter`, `StoneZone`/`Stone`/`HidePebble`/`HIDE_POINTS`, `SunsetZone`
  (night 0..1, thermal), `HeatGlow`/`applyHeat`, `Litter`/`litterAround`, `PassBlade/PassMoss/PassShadow`, moods,
  `followCam/walkPath/heroFocus`. Stills: `videos/01-ant/stills/v2_world_*.png` (the blue capsule there is only a
  stand-in for the hero). Scale: 1 AU = 1/350 m; the shrunk hero is 1.75 AU tall.
- The v1 edit `app/src/videos/ant/` is FROZEN (never edit it); you may copy patterns/code from it into ant2/.
  The sister channel's edit `<ROOT>\GlitchHistory\app\src\videos\onoda\` shows the camera quality the owner loves.

## Voice: `videos/01-ant/voice/voice.wav` (61.8 s) + `words.json`. Clause frames (30 fps):
0 What if you were the size of an… | 45 ant? | 85 At just five millimeters tall, | 141 walking a hundred meters would
take you about seven hours, | 246 and if you scream for help, | 285 nobody hears you, | 319 because your voice is now so
high it sounds like a dog whistle. | 424 Then it starts to rain, | 466 and every raindrop is heavier than you are, |
546 so each one hits you like a bathtub of water falling from the sky. | 661 Thirsty? | 684 One drop of dew holds more
water than you need for a whole day, | 783 but be careful, | 816 because at this size water sticks to you like glue, |
907 and if you fall in, | 939 you can't get out. | 971 Then something crawls out from under a rock. | 1048 It has thirty
legs, | 1090 it's as long as a bus, | 1136 and at your size it runs like a car doing five hundred kilometers an hour. |
1266 It's a centipede, | 1295 and it hunts things exactly your size, | 1366 so you hide under a stone until it's gone. |
1434 But when the sun goes down, | 1476 the real danger starts, | 1524 because tiny bodies lose heat super fast. |
1597 To stay warm, | 1638 you'd have to eat your own weight in food every couple of hours, | 1731 all night long, |
1768 while the ants just slow down and wait for the sun. (voice ends ≈ 1843; TOTAL = +30 f)
Anchor every beat to words with `T.at(...)` (check occurrence numbers in words.json), never raw frames.

## Segments, owners, hand-offs (absolute frames) — files in `app/src/videos/ant2/`
- `shots1.tsx` [0, SEG.rain): shrink + street + giant + dog.
- `shots23.tsx` [SEG.rain, SEG.monster): rain + dew.
- `shots4.tsx` [SEG.monster, SEG.cold): the centipede + hiding under the pebble.
- `shots5.tsx` [SEG.cold, TOTAL): sunset, cold, thermal, eating crumbs, ants waiting, the short ending.
Each exports `shotsN(): Shot[]` (absolute from/to, cam keys, look/grade, dof, scene) tiling its segment exactly.
Hand-offs through movement, agreed here:
- 1→23 at SEG.rain: shots1 ends tilting up to the overcast grey sky (frame mostly flat grey sky for the last ~6 f);
  shots23 starts from that grey sky tilting down as the first giant drop falls.
- 23→4 at SEG.monster: shots23 ends pushing through the dew drop (frame filled by refracted water, last ~6 f); shots4
  starts pulling out of a water drop by the big flat stone, into the quieter, darker stone area.
- 4→5 at SEG.cold: shots4 ends inside the pebble gap looking out at the bright warm opening, pushing toward it (frame
  filled by warm orange glare for the last ~6 f); shots5 starts from that glare, settling into the sunset.

## The owner's rules (check every shot)
- The hero from the side or the front — never only from behind. Something changes every ~3 s (a new camera angle or an
  event in frame); an emotion on his face every few seconds (v2 reactions/expressions).
- Show what the narrator names, when it is named (ant on "ant", dog hearing the whistle, drop vs hero, bus-like length,
  crumb as big as him…). NO text tags, no numbers on screen, no CTA/SUBSCRIBE.
- Smooth eased camera, no jerks or position jumps; transitions through things. Plausible actions: real contact with the
  ground, hands hold things, nothing clips through the hero, no levitation; creatures never touch or hurt him.
- Living background: a bee flies past, ants walk, a ladybug/spider — silent, small, in the background.
- Halftone dots stay fine and only in shadows (the cast handles it — don't override). Every light has a source.
- Faces/key action above y≈1350 (captions at y≈1460 later; the Shorts UI covers the bottom ~300 px).
- Family-friendly: tension, never harm.

## Check
`npx tsc --noEmit` clean; a test composition `WiAnt2_<N>` for your segment (full TOTAL length; add only your import +
Composition line to `app/src/Root.tsx` — other agents edit it too, so re-read before editing and keep edits minimal);
half-size stills every ~2 s of your segment into `videos/01-ant/stills/v2s<N>_<frame>.png`; look at every still and
iterate until the storyboard reads. Also render a short full-size range across your fastest camera move and check
consecutive frames for blur/shimmer (DOF must track the subject; textures must not crawl). Full-size ≤ 1.5 s/frame.
Final report ≤ 20 lines.
