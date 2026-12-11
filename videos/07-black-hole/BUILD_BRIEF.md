# What If 07 "Black Hole": build brief (2026-12-11)

`<ROOT>` = `C:\Studio`. Read first (only these): `<ROOT>\WhatIf\docs\BRIEF.md` (app, look, render-safety), the rules below,
`app/src/videos/blackhole/{timeline.ts,WiHole.tsx}`, `app/src/world/hole/{sky.tsx,suit.tsx}` (header comments = the API),
`<ROOT>\Generations\docs\QA_CHECKLIST.md`. Finished example of the same setup: `app/src/videos/space/shots*.tsx` +
`app/src/world/space/*` (What If 06) - copy helpers (`swap`, `exprSeq`, `ss`, `toPerson`) into your own file.

**Story (67.8 s, approved by the owner):** you drift on a spacewalk, the rope snaps, a black hole pulls you in. Nothing
escapes; it is a giant, so instead of becoming a noodle you cross the edge and feel nothing. Inside, the centre is your
future; thirty seconds left; maybe a door to another time. Your crew sees you slow down, redden and fade. And you wake up on
Earth ten years ago and see yourself in the window (part 2 follows). Tone: awe, tension, a little cartoon fun (the noodle).
NOT video 06 (that one: a T-shirt in vacuum above the blue Earth). Here: a white suit, NO Earth in space shots, deep black
space, a black ball in a warm ring of light.

## Shared pieces (coordinator's files: import, do not edit)
- `world/hole/sky.tsx`: `<HoleSky dir size ring stars .../>`, `<HoleLights/>`, `dirFrom(yaw, pitch)`, `HOLE_GRADE`.
  The hole is at infinity: animate `size` (angular radius, deg) and `dir` to make it grow / move; smooth, no jumps inside a shot.
- `world/hole/suit.tsx`: `<HeroSuit>` = YOU in the white suit with the jetpack (`jet` 0..1 flames, `redden`, `dim`, `lamp`,
  `helmet`, `visor`, `pack`), `HERO07`, `suitPoint(props, anchor)`. A pose, `expr`, `blink`, `look`, `reachL/R` as on `<You>`.
  Zero-g poses: float, tumble, waveBoth, brace, hugFloat, limpFloat, grabRail (cast/rig.ts). Expressions: cast/face.ts.
- `WiHole.tsx` draws ALL titles, the countdown and captions. You draw no text.
- If you need an optional prop in `cast/You.tsx`, `cast/rig.ts`, `cast/face.ts` or `engine/*`: additive and off by default only,
  with a "What If 07" comment, after taking the lock: `mkdir <ROOT>/remotion-tmp/whatif07-cast.lock` (rmdir when done; if it
  exists, wait). Never change what other videos see.

## Screen bands
Titles y 235-600 in: 0-85 (opening), 497-566 ("4,000,000 SUNS"), 964-995 ("SPAGHETTIFICATION"), 1431-1650 (a 0:30 countdown,
big at y 290-480 until 1489, then small at y 120-230), 1924-1961 ("10 YEARS AGO"), 2034-end ("PART 2"). Captions y 1430-1520
from frame 85. Keep faces and the key action in y 600-1380 whenever a title is up, else y 350-1380.

## Segments (absolute frames; exact starts = SEG, words = W). Cuts are suggestions; every shot >= 30 frames, aim 40-80.
| seg | frames | owner | voice | picture |
|---|---|---|---|---|
| s1 | 0-85 | A | What if you got sucked into a... black hole? | **A1** (0-~44) first frame already loud: you float beside your SHIP, 3/4 front, the rope from your belt to the ship; behind you far away the black ball in its ring of light. By "sucked" (17) the rope is already stretched tight and SNAPS (frame ~14-20: the two ends whip apart, a few fibres), you jerk away, shock. In the ship's round window two crew members see it. **A2** (~44-85) "black hole" (46): wider, front-on: you fly backward (toward the ball, i.e. away from the camera), arms reaching to the camera; the hole grows behind you |
| s2 | 85-206 | A | You fire your jetpack at full power... and you still slide backward. | **A3** (85-~136) medium, front 3/4: you slap the chest button at "fire" (91), both thrusters roar at "jetpack" (106), full at "power" (134), clenched face. **A4** (~136-206) side view: the ship left, the hole's glow right; you between, flames at full, and you still drift right toward the hole while the ship shrinks; relief drops into fear at "backward" (186) |
| s3 | 206-436 | A | To escape a black hole, you'd have to fly faster than light, and nothing can do that, not even light itself. That's why it looks black. | **A5** (206-~300) front: you stare at the ball, then pull a flashlight from the belt and switch it on at "light" (290). **A6** (~300-385) wide side view: the white beam shoots past the ball, BENDS at "nothing/even" and wraps into the black ball (the beam = a smooth glowing tube along a curved path that visibly grows from the lamp, then curls in and is swallowed at "light itself" 356-385). **A7** (385-436) close on your face, the black ball reflected small in the visor or beside you, totally black; the flashlight dies; gulp |
| s4 | 436-712 | D | And this one is a giant: four million suns squeezed into one dark ball, so heavy it bends the starlight behind it into a glowing ring. | **D1** (436-~496) THE scale shot: you tiny in front of the enormous ball (pull back smoothly). **D2** (~496-~600) "four million suns" (497): thousands of small glowing suns stream in from all sides and swirl ("squeezed" 540) into one ball that turns BLACK at "dark ball" (570-581). **D3** (~600-712) the stars behind slide past the ball's edge, their light bends into arcs and closes into the bright glowing ring at "ring" (692); you in the foreground (3/4 front or side) lit by it, awe |
| s5 | 712-997 | D | If it were a small black hole, your feet, being closer, would get pulled much harder than your head, and you'd stretch out like a noodle. Scientists really call it spaghettification. | an imagined "what if": a SMALL black ball just below your feet. **D4** (712-~785) you upright, the little ball under your boots, you look down at it, worried. **D5** (~785-~880) close on boots/legs: they start to stretch toward it ("harder" 837), the head stays put ("head" 859). **D6** (~880-997) full body: legs (and a bit of the body) stretch long, wavy, rubbery like a noodle at "stretch"-"noodle" (883-910), swaying in a spiral toward the ball; you stare at your own legs, goggle-eyed, comic, NO pain; boots stay boots; nothing tears |
| s6 | 997-1207 | D | But this one is so huge that your head and feet are pulled almost the same. So you cross the edge... and feel nothing at all. | **D7** (997-~1125) snap back: normal legs, the giant ball again filling the sky; you pat your legs, relief at "same" (1112). **D8** (~1125-1207) you cross the edge, quietly: front view, the blackness rises / closes round from both sides behind you until only a shrinking round patch of starry light is left, at "edge" (1150) it passes over you; you brace, eyes shut → open one blink later with both eyes: nothing happened ("nothing at all" 1177-1200), puzzled |
| s7 | 1207-1414 | B | Now the center isn't just a place anymore. It's your future, and turning back is as impossible as going back to yesterday. | inside. **B1** (1207-~1287) beautiful and strange: you float in black space where all faint light streaks / threads run toward ONE dark point ahead (a slow funnel of stretched starlight, deep blue-violet to warm gold). **B2** (~1287-1325) "your future" (1294): all the threads curve and point to the same spot. **B3** (~1325-1414) "turning back" (1320): you turn round and swim back with arms and jet, but every direction leads to the same point (the threads swing round with you and the point is ahead again); frustration; at "yesterday" (1394) you give up |
| s8 | 1414-1653 | B | You have about thirty seconds left. Nobody knows what's at the center, but some scientists think a spinning black hole could be a door to another time. | **B4** (1414-~1475) close on the face through the visor, your suit's lamps blink slowly, the stream reflected; fear (the 0:30 countdown is on top). **B5** (~1475-~1535) the dark point ahead, seen past your shoulder-side profile: pure unknown, the darkness swirls. **B6** (~1535-1653) the whole funnel starts to ROTATE at "spinning" (1568), the point opens into a bright glowing doorway / ring of white-gold light at "door" (1615); the light floods your face, wonder; at "time" (1635) the flash fills the frame (the next shot is the crew, so end bright, smooth, no strobe) |
| s9 | 1653-1861 | B | Back on the ship, your crew never sees you fall in. To them, you slow down at the edge, turn red, and fade away. | **B7** (1653-~1738) inside the ship: two crew members at the round window (front 3/4 from the window side so their faces read; the hole's light on them), horrified / hands on the glass. **B8** (~1738-~1806) their view: the window frame, outside the ball in its ring and tiny-medium YOU at its edge, moving slower and slower ("slow down" 1766-1774), frozen at "edge" (1789). **B9** (~1806-1861) same or closer: you turn red (`redden`) at "red" (1814) and fade (`dim` / opacity) to nothing by "away" (1841-1855); a crew member's face reacts, sad |
| s10 | 1861-end (2082) | C | And you? You wake up on Earth, ten years in the past... and through the window, you see yourself. | **C1** (1861-~1905) day, birds: close on you lying on a green lawn in the suit, eyes closed, blink open at "wake" (1886), grass round the helmet. **C2** (~1905-~1965) wide: you sit up / stand on the lawn of an American suburban house, sunny; 2010s hints without brands (a kid's bike, an older car in the drive, a mailbox); you look round, puzzled. **C3** (~1965-~2010) you step to the window and lean in, side view. **C4** (~2010-2082) THE picture: through the glass, inside the bright room, YOU ten years younger (12-13: the same face, hair and coral sweatshirt, `kid` ~0.5, height ~0.82) at a desk looks up and sees you; both faces in one frame (the spaceman's reflection / profile on one side, the kid on the other), both stunned. Hold to the end |

## Owners (one writer per file)
- **A** (Opus): `videos/blackhole/shotsA.tsx`, `world/hole/ship.tsx` (YOUR SHIP, exterior: re-dress `world/space/station.tsx`
  pieces so it does not look like 06's ISS: a compact white / dark-grey exploration ship with orange stripes, a big round
  window, one engine ring; export `<Ship/>` + `SHIP` layout constants incl. the window centre / radius and `TETHER`),
  `world/hole/propsA.tsx` (rope, flashlight, beam).
- **D** (Opus): `videos/blackhole/shotsD.tsx`, `world/hole/suns.tsx`, the noodle-legs prop (cast/rig + You, additive).
- **B** (Opus): `videos/blackhole/shotsB.tsx`, `world/hole/inside.tsx` (the funnel, the door), `world/hole/cabin.tsx` (ship
  interior with the round window; re-dress `world/space/module.tsx`; warm white / dark grey / orange accents).
- **C** (Sonnet): `videos/blackhole/shotsC.tsx`, `world/hole/yard.tsx` (reuse the daytime street / houses / rooms of earlier
  videos: `world/sleep/street*.tsx` with sky = 1, `world/ten/momHome.tsx`, `world/inv/bedroom*`, `cast/kid`-style specs).
- **CREW** (used by A and B): export from `videos/blackhole/crew.ts` (already there, read-only): `CREW1`, `CREW2`.

## Rules (owner, hard)
- **Camera:** front-on or from the side, never from behind a person. One smooth continuous move per shot, soft ease in / out,
  no shake. Background speed <= 8 px/frame at 1080 wide. Never attach the camera to a moving body.
- **Show it at the word.** Something new happens at least every 3 s.
- **Faces:** an emotion every few seconds; no smiling without a reason. Both eyes always the same: both open, both blinking
  (blink 4-5 frames), NEVER one eye closed (no `peek`). Change expressions only on a blink (`swap` helper).
- **No gore, nobody suffers.** Comic and tense, never painful.
- **No 3D bugs / no flicker (the owner's #1 complaint):** no hands through helmets / bodies, the rope never passes through a
  body or the ship, no coplanar surfaces (offset >= 5 mm), no thin shimmering far geometry, no per-frame random sparkle (seed
  by index, move smoothly), nothing pops in after a shot starts. Custom shaders: clamp the arguments of pow / sqrt / acos (a
  single NaN pixel becomes a black rectangle after the blur pass - it already happened here).
- Space is black, not blue. No Earth, no planets in s1-s9. No logos, flags, brands, agency badges, no text in the picture.
- **Assets first:** reuse `world/space/*`, `world/sleep/*`, `world/ten/*`, `world/inv/*`, `world/last/*`, `cast/*` (copy and
  re-dress); no downloads.
- A full-size frame must render in <= 1.5 s.

## Stills (one PC, one GPU: renders are queued by a lock)
`bash C:/Studio/remotion-tmp/whatif07-still.sh <A|B|C|D> <bundle|nobundle> <frame> [frame...]` (half-size PNG in
`videos/07-black-hole/stills/hole<X>_<frame>.png`; `bundle` after a code change; env `CAM='{"pos":[..],"look":[..],"fov":40}'` =
debug camera). Never call `npx remotion` yourself and never raise concurrency. Batch frames: several per call, few calls. Join
them with ffmpeg (`source C:/Studio/Generations/tools/env.sh`) and look at them critically; iterate until a picky viewer has
nothing to say. Type-check: `npx tsc --noEmit` in `app` (`export PATH="/c/Program Files/nodejs:$PATH"`); ignore errors in files
that are not yours. Check two consecutive frames (N, N+1) of each shot for sparkle in static areas. Do not git commit.

## Report (<= 15 lines)
Shots with frames; weak spots, honestly; frames of the key SOUND events in your segments; shared-file changes; the path of one
contact sheet `stills/hole<X>_sheet.png` (3-4 frames per shot, frame numbers burned in).
