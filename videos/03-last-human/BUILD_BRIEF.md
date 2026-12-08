# What If 03 "Last Human": build brief (2026-12-04)

Read first:
- `<ROOT>\WhatIf\CLAUDE.md` and `docs/BRIEF.md`: app, look, render-safety rule, stills command, working rules.
- `docs/DECISIONS.md`: the owner's rules. Every «Отзыв владельца» section is a hard rule.
- The storyboard `videos/03-last-human/shotlist.md` (Russian; the owner approved it). Follow it row by row.

**Tone:** no jokes. A quiet, realistic "what would really happen" film: silence, empty streets, nature taking back
the city, loneliness. The hero ("you", the channel hero in the coral sweatshirt) is the only person in the whole video.

## Voice, timeline, edit
- **Voice:** `app/public/audio/lasthuman/voice.wav` (52.9 s) + `videos/03-last-human/voice/words.json`.
- **Timeline:** `app/src/videos/lasthuman/timeline.ts`. `SEG` holds the segments and `W` the word beats (absolute
  frames, 30 fps). The voice ends at 1580; TOTAL is 1636. The coordinator fades to black over 1610–1630.
- **Segments:**

| seg | frames | owner | voice | picture (storyboard row) |
|---|---|---|---|---|
| s1 | [0, 103) | A | "What if you woke up... and everyone on Earth was gone?" | 1: bedroom, wakes (woke 15), at the window: the empty street (everyone 44, gone 83) |
| s2 | [103, 198) | B | "No cars. No planes. Just birds." | 2: empty crossroad (cars 112, planes 143, birds 175) |
| s3 | [198, 271) | C | "By noon, your phone loses signal:" | 3a: phone bars drop to "No service" (loses 239, signal 248) |
| s3b | [271, 349) | C | "cell tower batteries only last a few hours." | 3b: tower battery cabinet, the LED dies (batteries 288, hours 329) |
| s4 | [349, 455) | C | "That night, with no one to run them, the power plants shut down," | 4a: empty control room, alarms, turbines stop (power 418, shut 436) |
| s4b | [455, 589) | B | "and the city goes dark. And for the first time, you see the Milky Way over it." | 4b+5: city goes dark block by block (dark 482), tilt up to the Milky Way (milky 556) |
| s6 | [589, 662) | A | "By the next day, the taps run dry:" | 6a: kitchen tap sputters and dies (taps 626, dry 643) |
| s6b | [662, 712) | C | "water needs electric pumps." | 6b: pumping station, pumps wind down (pumps 691) |
| s7 | [712, 881) | D | "In a week, every fridge in town is rotting, so you live on canned food. It lasts for years." | 7: supermarket, warm fridges (rotting 781), canned food (canned 820), years 871 |
| s8 | [881, 1017) | B | "You hook up solar panels, and yours is the only lit window in the city." | 8: roof, solar panels (solar 910); night: one lit window (lit 976, city 1002) |
| s9 | [1017, 1152) | D | "In a few months, the gas in every car goes bad, so you ride a bike." | 9: autumn, jam of dead cars (car 1075), he rides a bike (bike 1134) |
| s10 | [1152, 1257) | D | "Deer walk down the highway. Grass breaks through the roads." | 10: deer on the highway (deer 1156), grass in the cracks (grass 1204) |
| s11 | [1257, 1462) | A | "But the real danger isn't hunger. Scientists say loneliness is as bad for you as smoking fifteen cigarettes a day." | 11: dinner alone at a table for four (loneliness 1345, a day 1448) |
| s12 | [1462, 1636) | B | "So every night, you leave your light on... just in case someone out there sees it." | 12: lamp on at the window (light 1510), pull back: one window under the Milky Way (sees 1567) |

- Need another word? Use `T.at("word#n")` in your own file.
- **Edit:** `app/src/videos/lasthuman/WiLast.tsx`, composition `WiLast`.
  - It merges the shot tables of A-D in time order, checks that they tile the timeline, burns in the captions and fades out.
  - Your stub file (`shotsA.tsx` … `shotsD.tsx`) holds placeholders. Replace them. Your shots must tile YOUR
    segments exactly (e.g. A: [0, 103), [589, 662), [1257, 1462)).
- **Do not edit** `WiLast.tsx`, `timeline.ts`, `Root.tsx`, the captions, `videos/invisible/*`, `world/inv/*` (the
  Invisible build owns them; you may import from them read-only, or copy a file into `world/last/` and change the copy).

## Owners (each file has one writer)
| agent | files | segments |
|---|---|---|
| **A** (home + hero) | `videos/lasthuman/shotsA*.tsx` (`shotsA()`), `videos/lasthuman/hero.ts`, `world/last/home*.tsx`; **shared:** `cast/You.tsx` — only NEW optional fields/props for the aged look, defaults unchanged | s1, s6, s11 |
| **B** (city + sky) | `videos/lasthuman/shotsB*.tsx` (`shotsB()`), `world/last/city*.tsx`, `world/last/sky*.tsx`, `world/last/birds*.tsx` | s2, s4b, s8, s12 |
| **C** (infrastructure) | `videos/lasthuman/shotsC*.tsx` (`shotsC()`), `world/last/tower*.tsx`, `world/last/plant*.tsx`, `world/last/pumps*.tsx`, `world/last/phone*.tsx` | s3, s3b, s4, s6b |
| **D** (store + roads) | `videos/lasthuman/shotsD*.tsx` (`shotsD()`), `world/last/cars*.tsx`, `world/last/store*.tsx`, `world/last/road*.tsx`, `world/last/bike*.tsx`, `cast/deer.tsx` | s7, s9, s10 |

**Shared pieces (write these FIRST, then put `// READY` on line 1 once the API is stable):**
- **D → `world/last/cars.tsx`:** our own sedan, hatchback, van and city bus (no brands, no badges), with options:
  colour, a door left open, dust and leaves 0..1, flat tyres. B uses it at the crossroad and in the night city.
- **B → `world/last/city.tsx`:** the city kit: blocks of mid- and high-rise buildings with windows, streets, a
  crossroad, traffic lights. Controls: lights on per block (0..1, so the city goes dark block by block), and ONE
  window that can stay lit — his. Export `HOME_BUILDING` / `HOME_WINDOW` (where his flat is) so s8 and s12 show the
  same window, and so A can put the bedroom view out of that window. A uses it for the view out of the window (s1).
- **A → `videos/lasthuman/hero.ts`:** `heroAt(stage)`. Stage 0 = day 1 to week 1 (s1–s7), 1 = weeks, light stubble
  (s8), 2 = months: longer messy hair, beard, a faded top (s9–s12). Already usable now; A tunes the look.
- Until a shared piece says `// READY`, build the rest of your shots first and come back to it.

## Rules (owner, hard)
- **Camera:**
  - Front-on or from the side, never from behind.
  - One slow, smooth, continuous move per shot (glide of at least 40 frames).
  - Something new every ~3 s: a new shot (cut on action or a 10–15 frame `xfade`) or a new event in frame.
  - The first shot of each segment starts with `xfade: 12` (a dissolve between places), except s1 (the first frame).
  - No flash transitions, no whips.
- **Show it at the word:** show what the voice names when it says it. The hero shows a clear emotion in every shot:
  confusion, unease, worry, awe, disgust, focus, a small smile, loneliness. Actions are believable: he sits, grips,
  rides; he never floats.
- **Nobody else:** no other people anywhere. Empty but not dead: wind in trees, birds, flies, deer, blinking lights,
  dust, leaves.
- **Text and brands:** no text labels on screen. Text only as part of the world (the phone's "No service"). No
  logos, no real brands, no real products. No cigarettes on screen.
- **Light:** every light has a source in the world. After the blackout (s4b on) the only artificial lights are
  emergency lamps (s4), batteries and his solar-powered lamp (s8 on).
- **Screen space:** captions sit at y ≈ 1430–1520 px. Keep faces and key action in the band y ≈ 350–1300.
- **No 3D bugs:** no pop-in on the first frame of a shot, no z-fighting, nothing inside anything. Check the first
  frame, a mid frame and the key-word frame of every shot.
- **Family-safe:** rotting food reads as mould and flies, never gross. No harm to animals.
- **Assets:** no downloads. Reuse what the three channels already have:
  - `<ROOT>\Generations\app\public\assets` (CC0 textures, HDRIs, models);
  - `<ROOT>\GlitchHistory\app\src\world`;
  - `<ROOT>\WhatIf\app\src\world` (`street3d.tsx`, `inv/apartment.tsx`, `inv/store*.tsx`, `inv/area51.tsx` night lights).
  - Copy files into `<ROOT>\WhatIf\app\public\assets\…` and add a row to `<ROOT>\WhatIf\assets\LICENSES.md`.
  - If a CC0 download is essential, name it in your report instead.
- **Speed:** a full-size frame renders in ≤ 1.5 s.

## Checks and report
- Run `npx tsc --noEmit` clean in `<ROOT>\WhatIf\app`.
- Half-size stills of the `WiLast` composition (run `npx remotion still` from `<ROOT>\WhatIf\app`):
  - name them `lastA_*` / `lastB_*` / `lastC_*` / `lastD_*` in `videos/03-last-human/stills/`;
  - look at them and iterate until they are good;
  - make one contact sheet `lastX_sheet.png`.
- Final report, ≤ 15 lines:
  - shots with their frames;
  - weak spots;
  - render time per frame;
  - frames of the key sound events in your segments (e.g. sit up, tap sputter, phone beep, LED off, alarm, lights
    off, pumps stop, pigeons take off, drill, lamp click, bike, deer hooves, fridge door);
  - any shared-file bugs.
