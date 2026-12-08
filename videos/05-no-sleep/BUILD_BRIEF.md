# What If 05 "No Sleep": build brief (2026-12-09)

Read first:
- `<ROOT>\WhatIf\CLAUDE.md` and `docs/BRIEF.md` (app, look, render-safety rule, stills command, working rules).
- `docs/DECISIONS.md` (every «Отзыв владельца» section is a hard rule) and `<ROOT>\Generations\docs\QA_CHECKLIST.md`
  (the owner's repeated complaints: flicker, hands through heads, empty world, smiling for no reason, shots < 1 s).
- A finished example of this exact setup (same engine, several agents, same file layout): `app/src/videos/tenmil/`
  + `app/src/world/ten/`, and `app/src/videos/lasthuman/` + `app/src/world/last/`. Copy their approach.

**Story (voice, Mike Mills):** "you" never need to sleep. Funny start (a burglar finds you awake on the couch at 3 AM,
you wave, he runs), a quick montage of what you do with 8 free hours every night, you meet a night nurse at a diner at
4 AM, marry her, have a daughter, take every 3 AM cry. Then the turn: every night at eleven they say "See you tomorrow"
and you sit by the window waiting for morning; for you tomorrow never comes, Monday just turns into Tuesday; you talk
to the streetlights. Sleep was giving you tomorrow. At seventy your wife falls asleep holding your hand ("See you
tomorrow") - gently, family-safe, never shown as death; the empty bed afterwards says it. 23 extra years alone, waiting
for morning; one long day that lasted seventy years. Final question to the viewer + "Follow for more".
Tone: warm and funny at first, then quiet and bittersweet. American small-town / suburban life. Night = cool blue moon
light + warm practical lamps; every light has a visible source.

## Voice, timeline, edit
- Voice: `app/public/audio/sleep/voice.wav` (61.4 s) + `videos/05-no-sleep/voice/words.json`.
- Timeline: `app/src/videos/sleep/timeline.ts`: `SEG` (segment starts) and `W` (word beats), absolute frames, 30 fps.
  Need another word? `T.at("word#n")` in your own file (`T.at("night#3")`, `T.at("you#12")`; ">" = word end).
- Edit: `app/src/videos/sleep/WiSleep.tsx`, composition `WiSleep` (captions + titles on; `--props '{"titles":false}'`
  hides the titles). It merges shotsA…shotsE in time order and throws if they don't tile the timeline. Your
  `shotsX.tsx` is a stub: replace it; your shots must tile YOUR segments exactly. HARD CUTS ONLY (no `xfade`).
- **Do not edit** `WiSleep.tsx`, `timeline.ts`, `Root.tsx`, captions, `engine/*`, other agents' files or other videos.
  Import read-only from `world/last/*`, `world/inv/*`, `world/ten/*`, `cast/*`, or copy a file into `world/sleep/` and
  change the copy (re-dress it so it doesn't look like the old video: other colours, furniture, wallpaper).
- Motion titles (coordinator, already in WiSleep): "3 AM" (y 230–420, frames ~68–128), "+8 HOURS" (~366–405),
  "MONDAY"/"TUESDAY" (~1135–1182), "+23 YEARS" (~1513–1563), the final question (y 210–800 from ~1734). In those
  frames keep faces and key action in y 600–1350. Captions sit at y ≈ 1430–1520: nothing important there, ever.

## Segments (approx frames; read the exact ones from SEG)
| seg | frames | owner | voice | picture |
|---|---|---|---|---|
| s1 | 0–338 | A | What if you never needed to sleep? Three AM. Everyone's asleep. A burglar climbs through the window... and finds you on the couch, watching TV. You wave. He runs. Nobody even woke up. | His parents' suburban house at 3 AM. A1: close, energetic push-in on young him on the couch, wide awake, TV glow on his face, a bowl of cereal, a wall clock 3:00. A2 ("Everyone's asleep", ~95): the parents' bedroom, mom and dad fast asleep (dad snoring, mouth open). A3 ("burglar" 132): the living-room window slides up, a cartoon burglar (black beanie, domino eye mask, striped long-sleeve, empty sack; no weapon) climbs in carefully, tiptoes, turns... A4 ("finds you" 188): reverse - him on the couch, deadpan, spoon in mouth, looking straight at the burglar; burglar freezes (big eyes). "You wave" 261: a small casual wave. "He runs" 283: the burglar scrambles back out the window. A5 ("Nobody even woke up" 305–338): outside, the burglar sprints off down the dark street past sleeping houses; only one window glows TV-blue - yours. |
| s2 | 338–411 | D | Every night, you get eight free hours. | D2: the same street at night (D's street kit), slow push toward the house: neighbours' windows go dark one by one (by "eight" 371 all dark except yours, warm). |
| s3 | 411–598 | B | You get ripped. You learn guitar. You read every book, binge every show, and learn to cook every dish. | Quick montage of nights, young him, each shot ONE clear composition: B3a (~411–447) his room/garage at night, dumbbell curls, his arms visibly pump up, proud. B3b (~447–481) on his bed strumming an acoustic guitar, focused → grin. B3c (~481–547) living-room armchair at night, a lamp: a tower of finished books beside him grows taller ("book" 499); at "binge" 517 he flops to the couch with the remote, the TV glows, empty snack bowls pile up. B3d (~547–598) kitchen at night: a pan flip with a flame whoosh ("cook" 564), then the counter/table full of finished dishes - pancakes, pasta, a roast, a cake ("dish" 584). Wall clocks show small hours (1:00, 2:00, 4:00…). |
| s4 | 598–715 | B | At four AM, in a diner, you meet a nurse coming off the night shift. | The roadside diner (`world/ten/diner.tsx` re-dressed: other neon colours/name, e.g. "OPEN 24 HRS"; a wall clock 4:00). B4a: him at the counter with coffee; the bell door opens, a tired nurse in teal scrubs walks in ("nurse" 671 she is clearly visible). B4b: she sits next to him, yawns; he slides her his slice of pie; she laughs; they look at each other, both smile. |
| s5 | 715–750 | B | You marry her. | One composition: a small backyard wedding at golden hour, a flower arch, string lights; they hold hands, petals/confetti fall, both beam. |
| s6 | 750–900 | C | You have a daughter. She cries at three AM, and you're already there. Your wife doesn't wake up once. | Their own small house (C builds it; same house for s6–s9 and s11). C6a: nursery at 3 AM, a night light, the baby in the crib starts crying ("cries" 774), clock 3:00. C6b: he is ALREADY there - lifts her and rocks her, she calms, tender smile ("already" 823). C6c ("wife" 853): the bedroom through the door - his wife sound asleep, peaceful; he walks past rocking the baby, finger to his lips ("once" 885). |
| s7 | 900–993 | C | But every night at eleven, they say, "See you tomorrow." | Upstairs hallway, a clock 11:00. His wife (pyjamas) and their daughter (~6, pyjamas, a stuffed bunny) at the bedroom doors wave goodnight and both say "See you tomorrow" (mouths at "see" 967); doors close, the light under the doors goes out. His wave back, the smile fading. |
| s8 | 993–1060 | C | And you sit by the window, waiting for morning. | Dark living room, he sits in an armchair at the window, chin on hand, a streetlight outside, the clock ticking. Slow push-in. Lonely, bored. |
| s9 | 1060–1186 | C | Except for you, tomorrow never comes. Monday just turns into Tuesday. | C9a: the same window, a smooth time-lapse from night to dawn (sky warms slowly - NO flashing); he hasn't moved, squints into the sunrise, exhausted. C9b: a tear-off wall calendar "MON"; at "Tuesday" 1169 he tears the page → "TUE"; his tired deadpan face. |
| s10 | 1186–1269 | D | You talk to the streetlights. They're the only ones awake. | Him, older (greying temples), on the curb/bench under a streetlamp on the empty night street, talking up to the lamp (mouth moves, a gesture), a moth circling; every house dark. D10b: closer, the lamp's warm pool on him; he nods at it like a friend. The lamp does NOT flicker. |
| s11 | 1269–1360 | C | Sleep wasn't stealing your time. It was giving you tomorrow. | C11a: older him in the bedroom doorway at night watching his wife and daughter asleep, warm hall light behind him, quiet. C11b ("giving" 1327): sunrise in that bedroom - they wake up fresh, stretch, the daughter smiles at him: they got a new day; he stands there, same as last night. |
| s12 | 1360–1472 | E | At seventy, your wife falls asleep holding your hand. "See you tomorrow." | Old age (E builds the old couple's bedroom). E12a: night, a bedside lamp: old wife in bed, old him in a chair beside her holding her hand. E12b: close on their two wrinkled hands, her face on the pillow: she whispers "See you tomorrow" (mouth at "see" 1451), closes her eyes with a soft smile; her hand stays in his. Gentle, warm, no drama. |
| s13 | 1472–1609 | E | All those nights add up to twenty-three extra years... alone, waiting for morning. | E13a: her side of the bed made and empty, her cardigan on the chair; ("+23 YEARS" title above). E13b ("alone" 1565): old him alone at the window at night, a streetlight outside, waiting for morning. |
| s14 | 1609–1734 | D | For you, it was one long day... that lasted seventy years. | D14: outside, a slow continuous pull-back from his lit window over the sleeping street and town; above, the sky cycles slowly through a couple of days (sun up, sun down, stars) while his window stays lit the whole time. Smooth, no flicker. |
| s15 | 1734–end | A | Would you give up sleep? Yes or no? Follow for more. | Back to the hook (loop): young him on the couch at 3 AM, TV glow; he slowly turns his head to the camera and raises an eyebrow, holding it (the question titles sit above him). |

## Owners (each file has one writer)
| agent | files | segments |
|---|---|---|
| **A** (cast + hook + ending) | `videos/sleep/shotsA*.tsx`, `videos/sleep/cast.ts`, `world/sleep/parents*.tsx`, `world/sleep/burglar*.tsx`, `world/sleep/baby*.tsx`; new OPTIONAL props in `cast/You.tsx` / `cast/face.ts` / `cast/rig.ts` (defaults unchanged, other videos must look byte-identical) | s1, s15 |
| **B** (nights, diner, wedding) | `videos/sleep/shotsB*.tsx`, `world/sleep/nights*.tsx`, `world/sleep/diner*.tsx`, `world/sleep/wedding*.tsx` | s3, s4, s5 |
| **C** (the family home) | `videos/sleep/shotsC*.tsx`, `world/sleep/house*.tsx` | s6, s7, s8, s9, s11 |
| **D** (the night street) | `videos/sleep/shotsD*.tsx`, `world/sleep/street*.tsx` | s2, s10, s14 |
| **E** (old age) | `videos/sleep/shotsE*.tsx`, `world/sleep/old*.tsx` | s12, s13 |

**Shared pieces (A writes `videos/sleep/cast.ts` FIRST, then puts `// READY` on its line 1; D does the same for
`world/sleep/street.tsx`). Until a piece says READY, build with a stand-in and come back to it.**
- `cast.ts` (A): `heroAt(age)` → props/spec for `<You>`: 0 = young (~20, the channel hero: coral sweatshirt, jeans),
  1 = family man (~32: henley or flannel, light stubble; `wedding: true` → navy suit jacket + white shirt),
  2 = middle-aged (~48: greying temples, tired eyes), 3 = seventy (white hair, glasses, wrinkles, cardigan, a slight
  stoop). Same face at every age. `wifeAt(age)`: 0 = nurse (teal scrubs, ponytail, a blank ID badge), wedding (simple
  white dress, flowers in hair), 1 = home (pyjamas / sweater), 3 = seventy (grey bun, nightgown or cardigan). Same face.
  `daughterAt(age)`: `<Baby>` swaddled bundle (small head, can cry: mouth open, scrunched eyes) for s6; ~6-year-old
  (child proportions: bigger head, shorter limbs - a new optional `kid` factor in `cast/You.tsx`, pyjamas, pigtails,
  a stuffed bunny) for s7, s11. `burglarSpec`. Mom and dad of the hook from `PEOPLE` re-dressed.
- `street.tsx` (D): `<NightStreet>`: an American suburban street at night - painted wooden houses with porches and
  lawns, trees (2–3 kinds), parked cars (`world/last/cars.tsx`, no brands), working streetlamps (warm pools), a moon,
  houses going on to the horizon; `windows` control per house (lit 0..1); `sky` 0..1 for night→dawn→day (smooth).
  A uses it for A5, C/E may use it as the view outside their windows (or a painted backdrop plane of it).

## Rules (owner, hard)
- **Camera:** front-on or from the side, never from behind (faces always readable). One smooth continuous move per
  shot, soft ease in/out; the hook (s1) may be closer and faster for the first 2 s. **Background speed ≤ 8 px/frame**
  at 1080 wide on any textured shot. Never attach the camera to a moving/breathing body or a hand.
- **Shot length:** min 30 frames, aim 45–90; the montage s3 is the only place with ~35-frame shots.
- **Show it at the word:** what the voice names is on screen when it says it (the burglar at "burglar", the wave at
  "wave", the guitar at "guitar", the nurse at "nurse", the crying baby at "cries", the calendar at "Tuesday"...).
- **Faces:** an emotion every few seconds. He does not smile without a reason: hook = deadpan/amused calm, montage =
  focus and pride, diner/wedding/baby = real smiles, from s7 on = tired, wistful, lonely. Switch expressions only on a
  blink (`swap` helper in `videos/tenmil/shotsA.tsx`).
- **Believable bodies:** feet on the floor, sitting touches the seat, hands hold things (no floating), no hand inside a
  head or body, nothing passes through anything (blankets, doors, the window frame vs the burglar).
- **No 3D bugs / no flicker (the owner's #1 complaint):** no two surfaces in one plane (offset ≥ 5 mm, or remove the
  hidden one), no thin far geometry that shimmers, no hard `step()` patterns far away, nothing pops in after a shot
  starts. TV glow and time-lapse light change SLOWLY and smoothly (no per-frame random flicker - a TV is a slow
  colour drift, ≥ 15 frames per change). Check TWO consecutive frames (N, N+1) of every shot at a quiet moment
  (`ffmpeg blend=all_mode=difference` or a Python diff): any sparkle in a static area is a bug.
- **World doesn't end:** every window shows something (street, trees, houses, sky), no blue void, no floating bushes.
- **Text:** only in the world (clocks, the calendar, the diner neon, "EP 1…"). No logos, brands, flags, badges.
- **Assets first:** reuse (`world/ten/*`: diner, home, momHome, town, street; `world/last/*`: home flat with kitchen,
  city, cars, lamps; `world/inv/*`: apartment with a sofa and a window, bedroom with a bed + lying poses
  `bedroomPoses.ts`, duvet; `cast/*`; `<ROOT>\Generations\app\public\assets`). Downloads only if essential, CC0, into
  `<ROOT>\WhatIf\assets\LICENSES.md`. Re-dress what you reuse so it doesn't look like video 02/03/04.
- **Speed:** a full-size frame ≤ 1.5 s.

## Checks and report
- `npx tsc --noEmit` clean in `<ROOT>\WhatIf\app`.
- Own bundle dir `<ROOT>/remotion-tmp/whatif05-<A..E>-bundle`. Half-size stills of `WiSleep`
  (`--scale=0.5 --props='{"post":{"dpr":0.5},"titles":false}'`, `--concurrency=1`) named `sleepX_*` in
  `videos/05-no-sleep/stills/`; look at them critically and iterate; one contact sheet `sleepX_sheet.png`.
- Final report ≤ 15 lines: shots with frames; weak spots; render time per frame; frames of the key SOUND events in
  your segments (TV, window slide, footsteps, wave, scramble, snore, dumbbell clank, guitar strum, page flip, remote
  click, pan sizzle/flame whoosh, diner door bell, coffee cup, wedding cheer, baby cry, door close, clock tick,
  calendar tear, lamp hum, moth, birds at dawn, whisper...); any shared-file changes.
