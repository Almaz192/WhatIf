# What If 04 "Ten Million": build brief (2026-12-06)

Read first:
- `<ROOT>\WhatIf\CLAUDE.md` and `docs/BRIEF.md`: app, look, render-safety rule, stills command, working rules.
- `docs/DECISIONS.md`: the owner's rules. Every «Отзыв владельца» section is a hard rule.
- The storyboard `videos/04-ten-million/shotlist.md` (Russian; the owner approved the script). Follow it row by row.
- A finished example of this exact setup (same engine, 4 agents, same file layout): `app/src/videos/lasthuman/`
  and `app/src/world/last/` — read how its shots, cameras, people and props are built and copy the approach.

**Story:** "you" find ten million dollars that fall out of an armored truck, hide it, live carefully for two years,
and get caught at the airport because the waitress remembered the one-dollar tip and gave the police her diner camera
footage. Tone: a light, tense, slightly funny "how you'd do it" story. The picture tells the story; the voice comments.
Family-safe: no weapons, no violence, the arrest is calm (handcuffs, no force).

## Voice, timeline, edit
- **Voice:** `app/public/audio/tenmil/voice.wav` (57.5 s) + `videos/04-ten-million/voice/words.json`.
- **Timeline:** `app/src/videos/tenmil/timeline.ts`: `SEG` (segment starts) and `W` (word beats), absolute frames,
  30 fps. Voice ends at 1717; TOTAL is 1765; the coordinator fades to black at the very end.
- **Segments:**

| seg | frames | owner | voice | picture (storyboard row) |
|---|---|---|---|---|
| s1 | [0, 150) | A | "What if you found ten million dollars... and every cop in the state is looking for it?" | 1: sidewalk, armored truck bump, 4 bags at your feet (found 15), grab and run, police lights (cop 95) |
| s2 | [150, 346) | B | "In your motel room, it's over two hundred pounds of cash, so first you hide it in four different places." | 2: motel room, bags on the bed, lift = heavy (pounds 219), four hiding places (four 304 … places 323) |
| s3 | [346, 539) | B | "From now on, you have to look broke, so at the diner, you order the cheapest thing and tip the waitress one dollar." | 3: crumpled jacket (broke 396), diner (diner 431), toast (cheapest 466), one bill on the check (dollar 522), waitress stares |
| s4 | [539, 681) | D | "Then you get a new passport with a new name and move to a town where nobody knows you." | 4: passport close-up (passport 573), shave, drive into a small town, welcome sign (town 638) |
| s5 | [681, 814) | C | "You never take the cash to a bank, because deposits over ten thousand dollars get reported." | 5: walks past the bank (bank 728), teller counts a thick stack, monitor icon (reported 806) |
| s6 | [814, 1000) | C | "You don't buy a sports car, you don't post online, and you don't tell anyone, not even your mom." | 6: showroom supercar (sports 850), phone photo of cash, pocket it (post 889), mom calls (mom 986) |
| s7 | [1000, 1155) | C | "Then you buy a small car wash, so the cash can slowly hide inside real customers' money." | 7: his car wash (wash 1045), till: customers' cash, he slips a stack in (slowly 1083, money 1144) |
| s8 | [1155, 1272) | A | "Two years later, the money looks clean, so you book a flight to a beach." | 8: season change, empty bags (clean 1201), laptop beach + plane button (book 1235), sunglasses (beach 1259) |
| s9 | [1272, 1418) | D | "At the airport, a camera scans your face... and an officer asks you to step aside." | 9: passport control, face frame on the officer's monitor turns red (face 1331), officer gestures (aside 1403) |
| s10 | [1418, 1603) | B | "Because that first night, the waitress remembered the guy who tipped her one dollar and showed the police her diner camera." | 10: flashback, diner at night, waitress holds the dollar (dollar 1527), shows a detective the camera video (camera 1583) |
| s11a | [1603, 1643) | B | "Ten million dollars..." | 11a: the dollar pinned on the diner wall |
| s11b | [1643, 1765) | D | "...and you got caught over a one-dollar tip." | 11b: airport, side view, officer puts on handcuffs (caught 1667), face "oh no", hold |

- Need another word? Use `T.at("word#n")` in your own file (e.g. `T.at("dollar#2")`, `T.at("cash#3")`).
- **Edit:** `app/src/videos/tenmil/WiTen.tsx`, composition `WiTen` (captions burned in). It merges the shot tables
  of A–D in time order and throws if they don't tile the timeline. Your stub `shotsA.tsx` … `shotsD.tsx` holds
  placeholders: replace them. Your shots must tile YOUR segments exactly.
- **Do not edit** `WiTen.tsx`, `timeline.ts`, `Root.tsx`, the captions, `engine/*` (another agent is fixing flicker
  in the engine right now; if the bundle breaks because of an engine change, wait a few minutes and retry), or any
  other video's files. You may import from `world/last/*`, `world/inv/*`, `cast/*` read-only, or copy a file into
  `world/ten/` and change the copy.

## Owners (each file has one writer)
| agent | files | segments |
|---|---|---|
| **A** (hook + hero + money) | `videos/tenmil/shotsA*.tsx` (`shotsA()`), `videos/tenmil/hero.ts`, `world/ten/money*.tsx`, `world/ten/truck*.tsx`, `world/ten/street*.tsx`, `world/ten/home*.tsx` | s1, s8 |
| **B** (motel + diner) | `videos/tenmil/shotsB*.tsx` (`shotsB()`), `world/ten/motel*.tsx`, `world/ten/diner*.tsx` | s2, s3, s10, s11a |
| **C** (town: bank, showroom, car wash) | `videos/tenmil/shotsC*.tsx` (`shotsC()`), `world/ten/town*.tsx`, `world/ten/bank*.tsx`, `world/ten/showroom*.tsx`, `world/ten/carwash*.tsx`, `world/ten/phone*.tsx` | s5, s6, s7 |
| **D** (passport + airport) | `videos/tenmil/shotsD*.tsx` (`shotsD()`), `world/ten/passport*.tsx`, `world/ten/airport*.tsx`, `world/ten/arrival*.tsx` | s4, s9, s11b |

**Shared pieces (A writes these FIRST, then puts `// READY` on line 1 once the API is stable):**
- **A → `videos/tenmil/hero.ts`:** `heroAt(stage)` → props for `<You>` (cast/You.tsx). Stage 0 = the find and the
  first night (s1–s3, flashback s10): coral sweatshirt + a crumpled grey jacket, light stubble. Stage 1 = new life
  (s4 after the shave … s7): clean-shaven, short new haircut, a cap, a plain work shirt. Stage 2 = two years later
  (s8, s9, s11b): summer shirt, sunglasses (off at passport control so the camera sees his face). Same face in all
  three. If `<You>` lacks an option (cap, jacket, sunglasses), add it to `cast/You.tsx` as a NEW optional prop with
  defaults unchanged (A only; tell the others in your report).
- **A → `world/ten/money.tsx`:** `<CashBag open? fill? />` (heavy canvas duffel / bank sack, no logos), `<CashStack />`
  (banded stack of hundreds), `<DollarBill />` (one $1 bill, flat or slightly crumpled; generic design, no real
  portrait — a simple oval and "1"). B uses bags in the motel and the dollar in the diner; C uses stacks in the
  bank and the car wash till; D may use a stack in nothing — fine.
- Until a shared piece says `// READY`, build the rest of your shots with a stand-in and come back to it.
- People: `Person` from `cast/people.tsx` (same model as the hero, recoloured) with your own `spec` for the
  waitress (B), detective (B), officer and airport staff (D), teller and car-wash customers (C), drivers (A). Uniforms
  without real badges, flags or logos. Cars: `world/last/cars.tsx` (no brands); A builds the armored truck (a boxy
  generic cash truck, no text except maybe "ARMORED"), C the showroom supercar (generic red coupe).

## Rules (owner, hard)
- **Camera:** front-on or from the side, never from behind. One smooth continuous move per shot (glide ≥ 40 frames).
  Something new every ~3 s: a new shot (cut on action or a 10–15 frame `xfade`) or a new event in frame. The first
  shot of each segment starts with `xfade: 12`, except s1 (the first frame) and hard cuts that land on a beat. No
  flash transitions, no whips.
- **Show it at the word:** what the voice names is on screen when it says it. The hero shows a clear emotion in every
  shot (shock, panic, effort, focus, smugness, temptation, a smile, joy, frozen fear, "oh no"). Actions are
  believable: he grips, lifts, sits; he never floats; nothing passes through anything.
- **Text:** no text labels over the picture. Text only as part of the world (signs, the town sign, "MOM" on the phone,
  "BANK", "CAR WASH", "DINER"). No logos, real brands, real flags, seals or badges.
- **Light:** every light has a source in the world (window, lamp, neon sign, police lights).
- **Screen space:** captions sit at y ≈ 1430–1520 px. Keep faces and key action in the band y ≈ 350–1300.
- **No flicker / no 3D bugs (new owner rule, all channels):** no z-fighting (no two surfaces in the same plane — offset
  decals ≥ 1 cm or use polygonOffset; no models inside each other), no thin far geometry that shimmers, no pop-in on the
  first frame of a shot. Flicker is invisible on one still: for each shot render TWO consecutive frames (N and N+1)
  at a quiet moment and compare them (ffmpeg `blend=all_mode=difference` or a small Python diff); any sparkle in a
  static area is a bug to fix.
- **Assets:** no downloads unless essential (then CC0 only, record in `<ROOT>\WhatIf\assets\LICENSES.md`). Reuse:
  `<ROOT>\WhatIf\app\src\world` (`last/*`: city, cars, store, home; `inv/*`: store, apartment, arena), `<ROOT>\WhatIf\app\public\assets`,
  `<ROOT>\Generations\app\public\assets`, `<ROOT>\GlitchHistory\app\src\world` (read-only; copy into WhatIf).
- **Speed:** a full-size frame renders in ≤ 1.5 s.

## Checks and report
- `npx tsc --noEmit` clean in `<ROOT>\WhatIf\app`.
- Your own bundle dir: `<ROOT>/remotion-tmp/whatif04-<A|B|C|D>-bundle`. Half-size stills of `WiTen`
  (`--scale=0.5 --props='{"post":{"dpr":0.5}}'`), named `tenA_*` … `tenD_*` in `videos/04-ten-million/stills/`; look at
  them and iterate until they are good; one contact sheet `tenX_sheet.png`.
- Final report ≤ 15 lines: shots with frames; weak spots; render time per frame; frames of the key sound events in
  your segments (bump, bags thud, sirens, zip, floorboard, door bell, cup, bill on the counter, razor, car, bank door,
  phone ring, brushes/water, laptop click, scanner beep, cuffs click…); any shared-file changes.
