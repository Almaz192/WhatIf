# What If 02 "Invisible": build brief (2026-12-04)

Read first:
- `<ROOT>\WhatIf\CLAUDE.md` and `docs/BRIEF.md`: app, look, render-safety rule, stills command, working rules.
- `docs/DECISIONS.md`: the owner's rules. Every «Отзыв владельца» section is a hard rule.
- The storyboard `videos/02-invisible/shotlist.md` (Russian), approved by the owner. Follow it row by row.

## Voice, timeline, edit
- **Voice:** `app/public/audio/invisible/voice.wav` (56.4 s) + `videos/02-invisible/voice/words.json`.
- **Timeline:** `app/src/videos/invisible/timeline.ts`. `SEG` holds the segments and `W` the word beats.
  - Segments: hook [0, 141), arena [141, 538), store [538, 871), area [871, 1486), finale [1486, 1717).
  - The voice ends at 1693; TOTAL is 1717.
  - Some word beats: invisible 19, tickets 52, locks 77, nobody 99, finals 189, security 248, courtside 276,
    highfive 322, seats 368, dollars 462, paid 499, open 575, grab 612, isnt 671, every 710, floating 782, run1 867,
    area 928, slip 971, deeper 1032, opens 1108, aliens 1186, turn 1223, heat 1345, glowing 1399, run2 1465,
    sneak 1514, phone 1605, dont 1640, hell 1664, out 1686.
  - Need another word? Use `T.at("word#n")` in your own file.
- **Edit:** `app/src/videos/invisible/WiInv.tsx`, composition `WiInv`.
  - It joins your shot tables, checks that they tile the timeline and burns in the captions.
- **Do not edit** `WiInv.tsx`, `timeline.ts`, `placeholder.tsx`, `Root.tsx` or the captions.

## Owners (each file has one writer)
| agent | files | segment |
|---|---|---|
| **A** (hero + bookends) | `videos/invisible/shotsA.tsx` (`shotsAHook()`), `shotsA_end.tsx` (`shotsAFinale()`), `shotsA_*.tsx`; **shared:** `cast/You.tsx` (the `invisible` prop only), new `cast/invisible.ts`; `world/inv/stadiumGate*.tsx`, `world/inv/apartment*.tsx` | 1 hook, 5 finale |
| **B** (NBA Finals) | `videos/invisible/shotsB*.tsx` (`shotsBArena()`), `world/inv/arena*.tsx` | 2 |
| **C** (store) | `videos/invisible/shotsC*.tsx` (`shotsCStore()`), `world/inv/store*.tsx` | 3 |
| **D** (Area 51) | `videos/invisible/shotsD*.tsx` (`shotsDArea()`), `world/inv/area51*.tsx`, `cast/aliens.tsx` | 4 |

- Make your own people, poses and props inside your own files.
  - People: `<Person spec={...}>` from `cast/people.tsx`, recoloured from the hero model (owner rule). No crude blobs.
  - Poses: `PoseDef` objects or functions passed to `pose` (see `cast/rig.ts`).
  - Do not edit `rig.ts`, `people.tsx`, `face.ts`, `toon.ts`, `engine/*` or another agent's files.
  - If a shared file has a bug, say so in your report.

## The invisible hero (agent A builds this FIRST)
- **Look:**
  - The viewer sees the hero ("you", coral sweatshirt, Retro-modern). The people in the shot do not.
  - He is see-through like clear glass: a light refraction of what is behind him and a thin light rim.
  - He casts no shadow.
  - His face and emotions stay readable (owner rule).
  - Everything he holds or touches is fully visible: money, popcorn, doors.
- **API:** `<You invisible={1} />`, where `invisible` goes from 0 (normal) to 1 (glass). The prop is already in
  `YouProps` as a no-op.
  - Agent A implements it in `cast/invisible.ts` and wires it into `You.tsx`.
  - When it works, A puts `// READY` on the first line of `cast/invisible.ts`.
- **B, C and D:** use `<You invisible={1} />` from the start. It renders as a normal hero until A is ready. Re-check
  your stills after `cast/invisible.ts` starts with `// READY`.
- People in the shot look *through* him: their eyes never meet his, except the aliens' (segment 4).

## Rules (owner, hard)
- **Camera:**
  - Front-on or from the side, never from behind.
  - One slow, smooth, continuous move per shot (glide of at least 40 frames).
  - Something new every ~3 s: a new shot, by a cut on action or a 10–15 frame `xfade`, or a new event in frame.
  - The first shot of each segment starts with `xfade: 12` (a dissolve between places).
  - No flash transitions, no whips.
- **Show it at the word:**
  - Show what the voice names when it says it.
  - The hero shows a clear emotion in every shot: wonder, glee, greed, "uh-oh", terror, a nervous smile, a slow
    heartbreak.
  - Actions are believable: he sits on the seat, his hands grip the money, he never floats.
- **Text and brands:**
  - No text labels on screen. Text only as part of the world: the ticket app total, the RESTRICTED AREA sign.
  - No logos or real brands. "NBA Finals" is only in the voice. The teams and colours are made up, and the players
    look like nobody real.
- **The world is alive:** passers-by, crowd motion, a fly at the store window, a fan. No dead empty frames.
- **Light:** every light has a source in the world.
- **Screen space:**
  - Captions sit at y ≈ 1430–1520 px (Montserrat Black 72).
  - Keep faces and key action in the band y ≈ 350–1300.
- **No 3D bugs:**
  - No pop-in on the first frame of a shot, no z-fighting, nobody inside anybody or inside a wall.
  - Check the first frame, a mid frame and the key-word frame of every shot.
- **Assets:** no downloads. Reuse what the three channels already have:
  - `<ROOT>\Generations\app\public\assets` (CC0 textures, HDRIs, models);
  - `<ROOT>\Generations\app\src\videos\gen02\locations\genx\Stadium.tsx` (a stadium to borrow ideas from);
  - `<ROOT>\GlitchHistory\app\src\world`;
  - `<ROOT>\WhatIf\app\src\world` (`thermal.tsx`, `street3d.tsx`).
  - Copy files into `<ROOT>\WhatIf\app\public\assets\…` and add a row to `<ROOT>\WhatIf\assets\LICENSES.md`.
  - If a CC0 download is essential, name it in your report instead.
- **Speed:** a full-size frame renders in ≤ 1.5 s.

## Segment notes (beyond the storyboard)
- **A, hook:**
  - At the stadium gate in the evening, he looks at his hands and goes glass on "invisible".
  - The ticket checker looks through him.
  - A STAFF ONLY door opens with a light push. The word may be on the door, as part of the world.
  - The last shot glides beside him as he walks in.
- **A, finale:**
  - In the cosy apartment the door opens "by itself" and he tiptoes in, grinning.
  - The girlfriend on the sofa whispers into the phone, cupping it, and glances at the door.
  - On "he'll never find out" she smiles and looks straight through him. A slow push in on his face: the smile
    slides off.
  - Hard cut to black at W.outEnd (1693), black to TOTAL.
- **B:**
  - The arena is the hero piece: crowd, lights, scoreboard (no logos).
  - Show him slipping under the guard's arm, the courtside seat between two VIPs, a dunk then the high five (the
    player stares at his own hand), and the neighbour's ticket app showing one big total.
  - Popcorn flies from the neighbour's bucket to his mouth.
- **C:**
  - The night store: the till drawer pops out, he scoops the cash to his chest, and the cashier turns to a floating
    stack of money.
  - The security monitor shows the money in 4 camera windows; a ceiling camera turns to follow it.
  - The cash streams out through the sliding doors, bills fluttering behind.
- **D:**
  - Desert sunset, fence, RESTRICTED AREA sign, tower, jeep.
  - A line of guards, one sneezes and he freezes.
  - Then the cargo lift going down, the white corridor and the heavy round door rolling open (blue light).
  - **Our own aliens:** soft, four-eyed, teal-grey, kind-looking, never the movie "greys". They sit at a table with
    cards and mugs, and all turn at once on "turn".
  - "They see heat": the thermal view (`world/thermal.tsx`), with him glowing orange-white.
  - On "light bulb" he looks at his glowing hands with a nervous smile and one alien waves.
  - "Run again": he runs down the corridor (side view) as the door rolls shut.

## Checks and report
- Run `npx tsc --noEmit` clean in `<ROOT>\WhatIf\app`.
- Half-size stills of the `WiInv` composition:
  - name them `invA_*` / `invB_*` / `invC_*` / `invD_*` in `videos/02-invisible/stills/`;
  - look at them and iterate until they are good;
  - make one contact sheet `invX_sheet.png`.
- Final report, ≤ 15 lines:
  - shots with their frames;
  - weak spots;
  - render time per frame;
  - for B, C and D: the frames of the key sound events (dunk, high five, till ding, doors, sneeze, lift, door roll,
    alien turn, run);
  - any shared-file bugs.
