# What If 06 "No Spacesuit": build brief (2026-12-10)

Read first:
- `<ROOT>\WhatIf\CLAUDE.md`, `docs/BRIEF.md` (app, look, render-safety rule, stills command), `docs/DECISIONS.md` (every
  «Отзыв владельца» section is a hard rule) and `<ROOT>\Generations\docs\QA_CHECKLIST.md` (the owner's repeated
  complaints: flicker, hands through heads, empty world, smiling for no reason, shots < 1 s).
- Finished examples of this exact setup (same engine, several agents, same layout): `app/src/videos/sleep/` +
  `app/src/world/sleep/`, `app/src/videos/tenmil/` + `app/src/world/ten/`. Copy their approach (helpers like `swap`, `ss`).
- Git Bash: `export PATH="/c/Program Files/nodejs:$PATH"` if `npx` is missing. Do not git commit (the coordinator does).

**Story (voice, Mike Mills, 64.5 s):** you are thrown out of a space station's airlock in a T-shirt, with no spacesuit.
Myth vs truth, each beat a real fact: you have ~15 s before you pass out; don't hold your breath (lungs would tear) - you
breathe out; you don't explode, but your skin puffs up a little; your spit bubbles (water boils at body temperature in
vacuum); you don't freeze (vacuum works like a thermos); you wave and shout at the window but there is no sound; after
~10 s your brain runs out of oxygen, grey, then dark; your heart keeps beating, you have ~90 s; your friend inside sees
you, reels you in by your safety cord, shuts the hatch, the air rushes back in. Finale: this really happened to a NASA
volunteer in the 1960s (a test suit lost its air in a vacuum chamber); he woke up when the air came back, and the last
thing he remembered was his spit starting to bubble -> back to you waking up in the airlock, touching your tongue (loop
to the first frame). Tone: tense, curious, NEVER gory - nobody suffers on screen beyond tension; the rescue is real.

**The owner's words for this video:** «сделай космос красивым и чёрным, покажи масштаб в одном кадре». So: deep BLACK
space, a beautiful Earth below (real blue oceans, white clouds, a thin glowing blue atmosphere rim at the limb), hard
white sunlight from one side + soft blue earthshine from below, the station's gold/silver/white details catching the
sun. ONE big scale shot (A2): from your face out to a wide where you are a tiny figure beside the huge station and its
solar wings, the curve of the Earth filling the bottom.

## Voice, timeline, edit
- Voice: `app/public/audio/space/voice.wav` + `videos/06-no-spacesuit/voice/words.json`.
- Timeline: `app/src/videos/space/timeline.ts`: `SEG` (segment starts) and `W` (word beats), absolute frames, 30 fps.
  Another word: `T.at("word#n")` in your own file (`T.at("air#5")`; ">" = word end).
- Edit: `app/src/videos/space/WiSpace.tsx`, composition `WiSpace` (captions + titles + clock header). It merges
  shotsA…shotsD in time order and throws if they don't tile. Your `shotsX.tsx` is a stub: replace it; your shots must
  tile YOUR segments exactly. HARD CUTS ONLY (no `xfade`).
- **Do not edit** `WiSpace.tsx`, `timeline.ts`, `Root.tsx`, captions, `engine/*`, other agents' files, other videos.
  Import read-only from `world/*`, `cast/*`, or copy a file into `world/space/` and change the copy.
- Screen bands: the clock header sits at y ≈ 100–220 for the whole video (from frame ~76 to SEG.s11); titles: the
  opening question y 250–720 (frames 0–122), "15 SECONDS" y 300–440 (~187–243), "1960s" y 300–460 (~1688–1734).
  Captions at y ≈ 1430–1520 from SEG.s2 on. Keep faces and key action in y 560–1380.

## Segments (frames from SEG / W; approx)
| seg | frames | owner | voice | picture |
|---|---|---|---|---|
| s1 | 0–126 | A | What if you were in space without a spacesuit... for ninety seconds? | **A1a** (0–~66) inside the small airlock: you (coral T-shirt, jeans, socks/sneakers, a safety harness belt with a bright cord clipped to a winch on the wall) float by the porthole, looking out at the Earth, curious → at "space" (22) a red lamp starts to pulse, you turn, uneasy; through the inner hatch's window your friend in the module, back to you, headphones on. A thermos is clipped by the wall. Hook may be close and fast. **A1b** (~66–126) at `W.hatchOpen` the outer hatch swings open, the air bursts out in a white frost cloud with a pen, a sticky note and the thermos, and throws you out: side view outside, you tumble out of the hatch, grab at a yellow handrail, the cord pays out; Earth below. Shock face. |
| s2 | 126–255 | A | No helmet, no air, and about fifteen seconds before you pass out. | **A2 THE SCALE SHOT** (one continuous shot): start close on your face from the side (panic, mouth clamped, hair, the T-shirt), one smooth ease-in-out pull-back (accelerating, then gliding), revealing the hatch, the module, the truss and the giant solar wings, until you are a tiny figure (~40–60 px tall, the coral shirt still readable) on the station's side with the whole curve of the Earth below and black space above. Speed: smooth, no jerk; it's OK that the hero gets small fast, but the background must not strobe. |
| s3 | 255–433 | A | Don't hold your breath, because the air in your lungs would expand and tear them, so you breathe out everything. | **A3a** (255–~382) close, from the side / 3-4 front: you hold the rail, cheeks puffed, holding your breath, eyes wide; at "expand" (334) your chest visibly swells, worry → alarm at "tear" (359). **A3b** (~382–433) you blow it all out: a big puff of breath that freezes into a slow drifting cloud of glittering ice crystals (smooth, NOT per-frame random sparkle), relief-ish but still scared. |
| s4 | 433–574 | B | You don't explode like in the movies, but your skin starts to puff up like a balloon. | **B4a** (433–~494) you squeeze your eyes shut and brace, shoulders up (waiting to explode), then open one eye: nothing; you check yourself. **B4b** (~494–574) close on your hands in front of you, the backs of the hands and fingers slowly puff up (mild, ~10–15 %, cartoon-safe, `swell`), your alarmed face behind them (shallow focus), cheeks a bit puffy too by "balloon" (555). |
| s5 | 574–788 | B | Then your spit starts bubbling, like it's boiling, because with no air pressing on it, water boils even at body temperature. | **B5a** (574–~663) extreme close-up of your face: mouth open, tongue out a little, tiny bubbles fizzing on the tongue (small clear spheres popping, smooth), your eyes cross down at it, disgusted surprise. **B5b** (~663–788) the friend's escaped water pouch / a floating ball of water drifts past your face; at "water boils" (718–735) it starts to boil: bubbles inside, it froths and puffs into vapour; you stare at it, then at the camera ("body temperature": you touch your own forehead). |
| s6 | 788–934 | B | And you don't freeze, because empty space can't pull the heat out of you. It works like a thermos. | **B6a** (788–~891) a medium side shot with the Earth behind: you hug yourself, shoulders up, bracing for the cold... no frost comes; you look at your bare arms, puzzled. A slow move. **B6b** (~891–934) the thermos (the one from A1) tumbles slowly past right in front of you; you catch it, look at it, then at yourself: ah. |
| s7 | 934–1107 | B | You wave at the window and shout for help, but nobody hears a thing, because sound can't travel without air. | **B7a** (934–~1004) from INSIDE the module looking out its window: your friend in the foreground (floating at a laptop, headphones on, nodding to music, back to the window); outside the window you wave both arms and shout (mouth wide) with the Earth behind you. **B7b** (~1004–1107) outside, from the side: you pound the window glass with your palm, shouting; there's no sound (the friend inside keeps nodding). Desperate. |
| s8 | 1107–1293 | C | After about ten seconds, your brain runs out of oxygen. Everything goes grey... and then dark. | **C8a** (1107–~1210) close: your eyelids get heavy, your face slackens, your fingers slip off the rail one by one. **C8b** (~1210–1293) wider (side): you drift limp, arms floating up, the cord slack; the image drains to grey (desaturate + slight dim, the shot's `grade`) and a dark vignette closes to full black at "dark" (1264); black until 1293. |
| s9 | 1293–1465 | C | But your heart keeps beating, and if someone pulls you in before those ninety seconds are up, you'll most likely wake up. | **C9a** (1293–~1340) from black: a close on your still face, eyes closed, calm (alive), a soft pulse in the light (or your chest rising very slightly) at "heart" / "beating". **C9b** (~1340–1465) inside the module: the friend takes off the headphones, turns toward the window ("someone" 1345) and sees you floating limp outside: shock; pushes off toward the airlock. |
| s10 | 1465–1612 | C | Your friend pulls you back by your safety cord, shuts the hatch, and the air rushes back in. | **C10a** (1465–~1534) the airlock, view from inside toward the open outer hatch (Earth outside): the friend hits the winch button, the cord reels in, your limp body slides in through the hatch. **C10b** (~1534–1612) at "shuts" the outer hatch swings shut, the red lamp turns green, at "air rushes" (1570) a white mist bursts from the vents, frost on the porthole; the friend holds you. |
| s11 | 1612–end (~1980) | D | And this really happened to a NASA volunteer in the sixties, when his test suit lost its air. He woke up as soon as the air came back, and the last thing he remembered... was his spit starting to bubble. | **D11a** (1612–~1708) a 1960s vacuum test chamber: a big steel room-sized cylinder with a round porthole door, warm-white work lights, cables; inside, a volunteer in a bulky silver 1960s pressure suit and round helmet (face behind the visor, a generic man) stands on a platform; outside, engineers (white shirts, narrow ties, short 60s haircuts) at a console of dials. "1960s" title above. **D11b** (~1708–1751) a hose pops off his suit, a puff of frost, he wobbles and slumps; the engineers jump to the console; a pressure dial needle drops. **D11c** (~1751–1833) the needle swings back up, the air comes back (mist), the man sits up and waves "OK" at the porthole; the engineers sag with relief. **D11d** (~1833–end) back in OUR airlock (A's set, same porthole as the first frame): you open your eyes, the friend beside you; you slowly stick out your tongue and touch it with a finger, cross-eyed ("spit" 1886, "bubble" 1915); hold, the coordinator fades to black. |

## Owners (each file has one writer)
| agent | files | segments |
|---|---|---|
| **A** (space kit + cast + hook + scale shot) | `videos/space/shotsA*.tsx`, `videos/space/cast.ts`, `world/space/*` EXCEPT `world/space/chamber*` and `world/space/suit60*`; new OPTIONAL props in `cast/You.tsx` / `cast/face.ts` / `cast/rig.ts` (defaults unchanged: other videos must look byte-identical) | s1, s2, s3 |
| **B** (puff, spit, thermos, window) | `videos/space/shotsB*.tsx`, `world/space/fxB*.tsx` (bubbles, water ball, frost) | s4, s5, s6, s7 |
| **C** (blackout, ninety seconds, rescue) | `videos/space/shotsC*.tsx`, `world/space/fxC*.tsx` | s8, s9, s10 |
| **D** (NASA 1960s + the loop) | `videos/space/shotsD*.tsx`, `world/space/chamber*.tsx`, `world/space/suit60*.tsx` | s11 |

**Shared pieces by A. A writes them FIRST (stand-ins are fine at first, the API must be stable), then puts `// READY` on
line 1 of each file. B, C, D build with simple stand-ins until a piece says READY, then switch.**
- `videos/space/cast.ts`: `HERO` (the channel hero re-dressed: coral `tee`, jeans, white sneakers with teal - same face
  and seed every shot), `FRIEND` (same model, re-coloured, different hair/skin, a navy crew polo with rolled sleeves,
  cargo trousers, over-ear headphones `headphones?: boolean`), seeds; `cordPath(...)` helper or `<SafetyCord from to slack>`
  (a bright orange cord from the harness belt to the winch / hatch, drapes with slack, never through bodies).
- New optional `You` props (A adds, documents in cast.ts): `swell` 0..1 (hands, fingers, cheeks puff up mildly);
  expressions `holdBreath` (cheeks puffed, lips pressed), `blowOut` (lips rounded, cheeks in), `scream` (mouth wide),
  `tongue` (mouth open, tongue tip out - B puts bubbles on it, D uses it for the loop), `limp` / eyes closed calm,
  `braceShut` (eyes squeezed); poses for zero-g: `float` (relaxed, limbs slightly bent, drifting), `tumble`, `grabRail`
  (one or two hands on a rail via reachL/R), `waveBoth`, `pound` (palm on glass), `hugSelf` (exists), `limpFloat` (arms
  drifting up), `pushOff`. Hair does not hang down in zero-g.
- `world/space/backdrop.tsx` `<SpaceBackdrop sun earth stars>`: black sky; the Earth (a big sphere far below, real day
  colours - NASA Blue Marble imagery is public domain (visibleearth.nasa.gov), 2–4K is enough; or CC0; cloud layer,
  a thin blue atmosphere glow on the limb); the sun (a white disk + bloom, off-frame or edge); stars: few, soft, ≥ 2.5 px
  at 1080 wide, constant (no twinkle) and dimmed when the sun is in frame. Earth turns imperceptibly or not at all.
- `world/space/station.tsx` `<Station>`: the exterior - white/silver modules with blanket (MLI) and panel seams, a
  truss, two to four HUGE solar wings (dark blue cells - use a texture with mipmaps / averaged colour when small, never a
  hard `step()` grid), radiators, yellow handrails, the airlock module with an outer hatch (`hatch` 0..1 open), small
  windows / a window with the module interior behind it (the friend visible), lamps. No flags, no agency logos, no text
  except a small hatch number. Exports anchor points: `HATCH`, `RAIL`, `WINDOW`, `WINCH`.
- `world/space/airlock.tsx` `<Airlock hatch lamp frost>`: the small cylindrical chamber inside - padded walls, handrails,
  a porthole with the Earth, the inner hatch with a small window to the module, the red/green lamp (`lamp` "red"|"green"),
  the winch with the cord, vents for the air mist, a clip for the thermos.
- `world/space/module.tsx` `<Module>`: the interior next to the airlock (a laptop on a bracket, cables, handrails,
  storage bags, soft lights) with the window to the outside (for B7a, C9b), the friend's spot.

## Rules (owner, hard)
- **Camera:** front-on or from the side, never from behind (faces always readable). One smooth continuous move per
  shot, soft ease in/out; the hook (s1) may be closer and faster. **Background speed ≤ 8 px/frame** at 1080 wide on any
  textured background (the scale shot: the station must not strobe while it shrinks - check with two frames). Never
  attach the camera to a moving body or hand. No camera shake.
- **Shot length:** min 30 frames, aim 45–90.
- **Show it at the word:** what the voice names is on screen when it says it (hatch, breath, chest at "expand", the
  hands at "skin", the bubbles at "spit", the water ball at "water", the thermos at "thermos", the window at "window",
  black at "dark", the friend at "someone"/"friend", the cord at "cord", the hatch at "shuts", the mist at "air rushes",
  the 1960s chamber at "NASA", the hose at "lost its air", the tongue at "spit").
- **Faces:** an emotion every few seconds; no smiling (it's a tense video) except relief at the very end if you like.
  Switch expressions only on a blink (`swap` helper in `videos/sleep/shotsD.tsx`).
- **Zero-g bodies:** things float and drift slowly, nothing falls; no hand inside a head or body, the cord never passes
  through a body or the hatch frame, nothing passes through anything.
- **No 3D bugs / no flicker (the owner's #1 complaint):** no two surfaces in one plane (offset ≥ 5 mm or remove one), no
  thin far geometry that shimmers (handrails / truss / panel seams far away: thicken or fade), no hard `step()` patterns
  far away, no per-frame random sparkle (ice, bubbles, stars move smoothly), nothing pops in after a shot starts. Check
  TWO consecutive frames (N, N+1) of every shot at a quiet moment (`ffmpeg blend=all_mode=difference` or a Python diff):
  any sparkle in a static area is a bug.
- **Lights have reasons:** the sun, earthshine, cabin lamps, the hatch lamp. Space is black, not grey-blue.
- **Text:** only in the world (a hatch number, dials). No logos, brands, flags, agency badges.
- **Assets first:** reuse `cast/*` (the hero, `<Person>`, `PEOPLE` for engineers), `world/ten/*`, `world/last/*`,
  `world/sleep/*` props (lamps, cables, laptop?), `<ROOT>\GlitchHistory\app\src\world\*` (read-only: copy and re-dress),
  `<ROOT>\Generations\app\public\assets`. Downloads only if essential, CC0 / public domain, recorded in
  `<ROOT>\WhatIf\assets\LICENSES.md`.
- **Speed:** a full-size frame ≤ 1.5 s.

## Checks and report
- `npx tsc --noEmit` clean in `<ROOT>\WhatIf\app`.
- Own bundle dir `<ROOT>/remotion-tmp/whatif06-<A..D>-bundle`. Half-size stills of `WiSpace`
  (`--scale=0.5 --props='{"post":{"dpr":0.5},"titles":false,"captions":false}'`, `--concurrency=1`) named `spaceX_*` in
  `videos/06-no-spacesuit/stills/`; look at them critically and iterate; one contact sheet `spaceX_sheet.png`.
- Final report ≤ 15 lines: shots with frames; weak spots; render time per frame; frames of the key SOUND events in your
  segments (alarm on, hatch open + air burst, cord whir, breath hold / blow-out, ice tinkle, eye-squeeze, fizz on the
  tongue, water boiling, thermos catch, palm on glass, slip off the rail, heartbeat, headphones off, push-off, winch
  button + reel, hatch slam, lamp ding, air rush, 1960s hose pop, dial needle, chamber hiss, relief); shared-file changes.
