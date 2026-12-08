# What If 01 "Ant" — build brief for the shot agents (2026-11-29)

Read first: `<ROOT>\WhatIf\docs\BRIEF.md` (look, stack, render-safety rule, stills command), `docs/DECISIONS.md`,
`videos/01-ant/SCRIPT.md` (v3 text = final; the tardigrade is CUT), `videos/01-ant/shotlist.md`,
`app/src/videos/ant/timeline.ts` (T.at word anchors, SEG boundaries, TOTAL ≈ 2351 f), the cast API
`app/src/cast/index.ts` (You — Retro-modern hero, poses/exprs; Ant, Antlion, Centipede, GiantShoe) with sheets in
`<ROOT>\WhatIf\characters\sheets\`, and the world API `app/src/world/index.ts` (ant units AU = 1/350 m: the shrunk hero is a
normal 1.75 AU person; zones StreetZone/CraterZone/GrassZone/StoneZone/DuskZone; shrinkPath; followCam third-person
helper; walkPath; PassBlade/PassMoss/PassShadow; moods; HeatGlow/applyHeat for thermal) with stills in
`videos/01-ant/stills/world_*.png`. Working examples: `app/src/world/WiWorld.tsx`, `app/src/cast/WiCast.tsx`, and the
sister channel's long-take edit `<ROOT>\GlitchHistory\app\src\videos\onoda\` (shots12/34/5, Gh01.tsx) — the owner LOVES
that camera style (long continuous moves, transitions through things); match its quality.

## Voice (final): `videos/01-ant/voice/voice.wav` (77.5 s) + `words.json`. Sentences (s):
0.00 What if you were the size of an… | 1.68 ant? | 3.00 At just five millimeters tall, one step covers two millimeters,
so a single meter takes five hundred steps, about four minutes, and crossing the street would take you forty minutes. |
13.88 You scream for help, but nobody hears you, because your voice is now so high that it sounds like a dog whistle. |
19.76 In the dirt you find a crater twenty meters wide, so stay away from the edge, because at the bottom an antlion
hides under the sand, waiting for something to slide in. | 28.70 Thirsty? | 29.54 One drop of dew holds more water than
you need for a whole day, but be careful, because at this size water sticks like glue, and if you fall in, you can't
get out. | 39.02 Then something crawls out from under a rock. | 41.66 It has thirty legs, it's as long as a bus, and
its front legs have turned into venom fangs. | 47.16 It's a centipede, and it hunts things exactly your size. | 50.70
You hide until it's gone, but when the sun goes down, the real danger starts, because tiny bodies lose heat super fast.
| 57.40 Ants are cold-blooded, so they don't need to stay warm, but you do. | 61.76 The smallest mammal on Earth, a
shrew as light as a paperclip, has to eat every few hours or it dies, and you're a thousand times lighter than that. |
70.58 You survived the crater, the water and the monster, but the cold would get you. | 75.04 Subscribe if you think
you'd make it to sunrise. (ends 76.78)
Anchor every beat to words with `T.at(...)`, never raw seconds.

## Segments, owners, hand-offs (absolute frames)
- `shots1.tsx` [0, SEG.crater): the shrink + street; ALSO the global `tags.tsx` (scale tags for the whole video).
- `shots23.tsx` [SEG.crater, SEG.monster): the crater + the dew.
- `shots45.tsx` [SEG.monster, TOTAL): the centipede + the cold ending + the SUBSCRIBE end card.
Each exports `xxxShots(): Shot[]` tiling its segment exactly (cam keys, look/grade, dof, scene). Hand-offs through
movement, agreed here: 1→23 at SEG.crater: shots1 ends with the camera following the hero off the pavement edge,
dipping low through a dark sidewalk crack/shadow (frame mostly dark grey for the last ~6 f); shots23 starts rising out
of that shadow onto the golden dirt. 23→45 at SEG.monster: shots23 ends passing through the green moss (PassMoss, the
frame filled with moss for the last ~6 f); shots45 starts emerging from the moss into the darker stone area.

## Camera + hero
Third-person game camera most of the time (`followCam`: behind and slightly above the hero at ant height), but with
cinematic freedom on key beats (tilt up the giant leg, lean over the pit edge, the centipede reveal pull-back, the final
rise). The hero ("you", Retro-modern) mostly from behind/3/4; faces on reactions. Faces/action above y≈1350 (captions
later at y≈1460; the Shorts UI covers the bottom ~300 px).

## Tags (tags.tsx, owned by shots1): yellow comic letters with a dark-blue 3D extrude like the channel art
`<ROOT>\WhatIf\reference\channel\channel_art.png` (font: Luckiest Guy is in public/fonts; or a similar OFL comic font),
pop in with a bounce, hold ~2 s, pop out, top third of the frame; anchored to words: "1 m = 500 STEPS" (five hundred
steps), "STREET = 40 MIN" (forty minutes), "PEOPLE = 600 m TALL" (when the giant leg is shown, ~"nobody hears"),
"CRATER: 20 m WIDE" (twenty meters wide), "CENTIPEDE = BUS" (as long as a bus). Export `<AntTags/>`.

## Hard rules
Family-friendly: tension only, nobody gets hurt. Render-safety rule. Full-size ≤ 1.5 s/frame.

## Check
`npx tsc --noEmit` clean; a test composition for your segment (full TOTAL length; add only your import + Composition line
to `app/src/Root.tsx`); half-size stills of ~10 key beats into `videos/01-ant/stills/<tag>_<frame>.png`; look at every
still and iterate. ALSO render a short full-size frame range across your key motion and check consecutive frames for
blur/shimmer (lesson from the sister channel: DOF must track the subject; textures must not crawl). Report ≤ 20 lines.
