# What If 08 "Infinite Luck": build brief (2026-12-13)

`<ROOT>` = `C:\Studio`. Read first (only these): `<ROOT>\WhatIf\docs\BRIEF.md` (app, look, render-safety), this file,
`videos/08-infinite-luck/SCRIPT_v4_user.md` (THE script: the user's own, approved word for word: every picture note there is
required), `app/src/videos/luck/timeline.ts`, `<ROOT>\Generations\docs\QA_CHECKLIST.md`. Finished examples of the same setup:
`app/src/videos/blackhole/shots*.tsx`, `app/src/videos/sleep/*` (copy helpers `exprs`, `ss`, `gl5`, `even` into your own file).

**Story (71.6 s, voice approved):** a schoolboy finds an old coin heads up on a wet night street and from then on he never
loses: a smiley face on the answer sheet scores 100/100, a half-court shot wins a car, a $5 garage-sale painting is worth two
million, every bus waits. Then, scrolling his photos, he sees his best friend in the background of every win, failing. Luck
is taken from the person closest to you. He puts the coin back and walks away: rain, a pigeon on his head, he laughs, and the
friend runs up and covers him with his grey hoodie. Split screen coin vs friend, then the loop: someone else's sneakers stop
by the coin. Tone: fun, warm, a little sad in the turn. Luck = believable coincidences, never magic / superpowers.

## THE FRIEND RULE (the user's, hard)
- The friend is in EVERY shot before the turn (s2-s11), always to the side or behind the hero, OUT OF FOCUS (DOF), muted colours.
- Always the same clothes: a GREY hoodie (`#8a8d91`-ish) and a SMALL ORANGE backpack. A passer-by on first viewing, easy to
  spot on rewatch.
- His bad luck happens silently and without emphasis: no slow-mo, no camera move toward him, no sound. All sound and effects
  belong to the hero's wins.
- s13 (0:47): the SAME shots again, now with the friend in focus (`replay*` exports below).

## Cast: `videos/luck/cast.ts` (owner A; B imports, never copies)
- `HERO` (a ~15-year-old schoolboy: the channel hero `YOU` from `cast/You.tsx` made younger: `kid` ~0.3, height ~0.92, the
  coral sweatshirt + jeans; `HERO_SEED`), `FRIEND` (same age, different face / hair / skin, GREY hoodie `top: "sweat"`, jeans,
  `FRIEND_SEED`), `<Backpack matrix|at>` (small orange backpack worn on the friend's back: a new prop, built from the friend's
  torso matrix like `handMatrix` in `world/inv/arenaCast.tsx`), extras' specs (teacher, appraiser, seller, fans) built from
  `cast/people.tsx` / `world/inv/arenaCast.tsx` re-dressed.
- A writes cast.ts FIRST (within the first ~20 min) with the line `// READY` at the top; B waits for it (until then B works on
  locations / props). After READY: signatures never change.
- If you need an optional prop in `cast/You.tsx`, `cast/rig.ts`, `cast/face.ts` or `engine/*`: additive and off by default only,
  with a "What If 08" comment, after taking the lock `mkdir <ROOT>/remotion-tmp/whatif08-cast.lock` (rmdir when done; wait if it
  exists). Never change what other videos see.

## Screen bands (WiLuck.tsx draws ALL text: titles, the WINS counter, captions, "COIN or FRIEND?". You draw no text in 2D.)
Title "WHAT IF YOU HAD INFINITE LUCK?" y 235-600 during s1. WINS counter top-left y 110-200 from s2 to s15. Captions y 1430-1520.
Keep faces and the key action in y 600-1380 during s1, else y 250-1380. Text INSIDE the world is fine when it is part of the
picture: "A+", "F" (red), "100/100" on the sheets, a price tag "$5", no real brands / test names / logos.

## Segments (absolute frames = `SEG` in timeline.ts; word beats = `W`). Every shot >= 30 frames, aim 45-90. Hard cuts.
| seg | ~frames | owner | voice | picture (from the user's script) |
|---|---|---|---|---|
| s1 | 0-136 | A | What if you had infinite luck? Like, you could never lose. Ever. | night street after rain (`world/sleep/street.tsx` NightStreet, wet asphalt, puddles reflecting street lamps). Close: an OLD coin heads up on the wet asphalt, a soft glint. First frame already beautiful and readable; slow push-in |
| s2 | 136-250 | A | It starts with an old coin on the sidewalk. Heads up. You pick it up. | the hero's hand picks it up at "pick" (232) (soft clink); he turns it curiously and pockets it (face 3/4 front, curious). FRIEND: a couple of steps behind, eyes on his phone, half out of frame, out of focus |
| s3 | 250-357 | B | The next morning, there's a big test. You didn't study at all. | classroom (`world/sleep/classroom.tsx`, morning). An answer sheet with rows of A B C D bubbles in front of him; his eyes dart, a drop of sweat runs down his temple. FRIEND: next desk, out of focus, writing hard |
| s4 | 357-478 | B | So instead of answering, you fill in the bubbles to draw a smiley face. | top view of the sheet: he fills bubbles and they form a smiling face (bubbles fill one by one from "fill" 406 to "face" 457); then his face: holding back laughter, hand over mouth |
| s5 | 478-591 | B | One hundred out of one hundred. Every single answer was right. | the teacher puts down the sheet with the smiley and a huge red "A+" ("100/100"), the teacher stunned, glasses slid down the nose; the hero stares, mouth open. FRIEND: background, out of focus, gets a red "F", drops his head on the desk (export `replayF`) |
| s6 | 591-760 | A | That weekend, at a basketball game, they pick one fan to shoot from half court. Make it, win a car. | the arena (`world/inv/arena.tsx` + `arenaCast.tsx`): on the big screen under the roof a car with a bow (re-dress `world/ten/showroom.tsx` Supercar, a modest new car, not a supercar badge); a spotlight beam roams the stands and stops on the hero. FRIEND: sitting next to him, partly hidden by his shoulder |
| s7 | 760-863 | A | They pick you. Your hands are shaking. You just throw it. | the hero at mid-court, thousands around; close: shaking hands on the ball; he shuts both eyes (both, briefly) and throws with all his strength at "throw" (840) |
| s8 | 863-908 | A | Swish. | the ball flies in slow motion, sound drops out; it goes clean through the rim at "swish" (877), only the net's swish |
| s9 | 908-996 | A | Brand new car. You can't even drive yet. | sound back with a bang, confetti falls; he hugs the car's hood and laughs. FRIEND: in the stands behind him, small, his phone slips and breaks; no sound (export `replayPhone`) |
| s10 | 996-1172 | B | Then, at a garage sale, you buy an old painting for five bucks. It's worth two million dollars. | a sunny suburban garage sale (`world/sleep/street*` by day + tables of junk): he hands the seller a crumpled $5 and carries away a dusty painting; then a workshop: an appraiser in white gloves drops his magnifier at "million"; the hero holds his head. FRIEND: outside the workshop window someone rides off on his bicycle, the friend runs after it (export `replayBike`) |
| s11 | 1172-1306 | B | Every guess is right. Every shot goes in. Every bus waits for you. | quick montage (each >= 30 frames, one per phrase): traffic lights turn green by themselves as he walks; a toy in a claw machine drops right into his hands; a bus opens its doors exactly in front of him (`world/last/city*` bus re-dressed clean and modern, daytime). FRIEND: at the bus stop, the doors close in his face (export `replayBus`) |
| s12 | 1306-1417 | B | Life is perfect. Until you look at the photos. | evening, his bedroom (`world/inv/bedroom.tsx` re-dressed for a teen), he lies on the bed scrolling photos of his wins on his phone (`Phone` from arenaCast; the screen = a gallery of small coloured thumbnails), smiling |
| s13 | 1417-1540 | B (+A) | In every single one, in the background... is your best friend. | THE TURN: the camera zooms photo by photo, the background comes into focus: the same shots as before, frozen at the friend's moment: F (s5), the broken phone (s9), running after the bike (s10), the bus doors (s11). ~30 frames each. Quiet tense music. WiLuck assembles them from the `replay*` exports and draws the photo frame |
| s14 | 1540-1690 | B | Your luck isn't free. Someone pays for it. And it's always the person closest to you. | close on his face, the smile slowly fades; he turns to the coin on the nightstand (the WINS counter turns red: WiLuck) |
| s15 | 1690-1803 | A | So you put the coin back on the street, heads up... and walk away. | the same night street (s1 framing): he puts the coin exactly as it lay at the start and walks away without looking back (face / profile visible before he turns; never only his back for the whole shot) |
| s16 | 1803-1925 | A | It starts pouring. A bird lands on your head. And you laugh. | downpour (`world/rain.tsx`), a pigeon lands on his head at "bird"/"lands" (1841-1850); soaked, he throws his head back and laughs; the FRIEND runs up, laughs too and covers him with his grey hoodie (the friend in a T-shirt underneath) |
| s17 | 1925-2053 | A | Infinite luck... or your best friend? Tell me in the comments what you'd pick. | split screen: left the coin shining gold, right the hero and the friend laughing in the rain. Export two scene shots `split17Left` / `split17Right` (each framed for a 540x1920 half: keep the subject in x 0-540 of the full frame or provide a camera for a half-width view); WiLuck composes them and writes "COIN or FRIEND?" |
| s18 | 2053-end | A | And subscribe. Maybe some of the luck rubs off on you. | the last shot = the first: the coin heads up on the wet asphalt (same framing as frame 0 for a seamless loop); someone else's sneakers stop next to it, a hand reaches down. The very last frame must cut cleanly back to frame 0 |

## `replay*` exports (for s13)
Owner of the original shot exports `replay<Name>(from: number, to: number): Shot` = the same scene frozen at the friend's
moment, the camera starting where the original shot's camera was and slowly pushing toward the friend, DOF focus moving from
the hero onto the friend in the first ~8 frames (the friend sharp, the hero soft). `replayF`, `replayBike`, `replayBus` (B),
`replayPhone` (A). B builds s13 out of them (import `replayPhone` from `shotsA.tsx`; if A's is not ready yet, leave a TODO
and report it).

## Owners (one writer per file)
- **A** (Opus): `videos/luck/cast.ts`, `videos/luck/shotsA.tsx` (s1, s2, s6-s9, s15-s18 + `replayPhone`, `split17Left/Right`),
  `world/luck/*A*.tsx` (coin, wet street dressing, arena re-dress, car, confetti, pigeon), `src/devLuckA.tsx`.
- **B** (Sonnet): `videos/luck/shotsB.tsx` (s3-s5, s10-s14 + `replayF/Bike/Bus`), `world/luck/*B*.tsx` (answer sheet with
  bubbles, garage sale, workshop, claw machine, traffic lights, bus re-dress, teen bedroom), `src/devLuckB.tsx`.
- Coordinator: `timeline.ts`, `WiLuck.tsx`, `Root.tsx`, captions, sound.

## Rules (owner, hard)
- **Camera:** front-on or from the side, never only from behind a person. One smooth continuous move per shot, soft ease in /
  out, no shake (the hook may be close and fast). Background speed <= 8 px/frame at 1080 wide. Never attach the camera to a body.
- **Show it at the word.** Something new at least every 3 s.
- **Faces:** an emotion every few seconds; no smiling without a reason. Both eyes always the same: both open, both blinking
  (blink 4-5 frames), NEVER one eye closed (no `peek`). Shutting the eyes = both, briefly. Change expressions on a blink.
- **Realistic luck:** coincidences only, nothing floats or bends unnaturally (the coin does not glow like magic: a soft
  reflection of a street lamp is enough; s17's gold shine may be stronger).
- **No 3D bugs / no flicker (the owner's #1 complaint):** no hands through heads / bodies, no coplanar surfaces (offset >= 5 mm),
  no thin shimmering far geometry, no per-frame random sparkle (seed by index), nothing pops in after a shot starts. Clamp
  shader math (a NaN pixel = a black rectangle after blur). Rain: streaks seeded by index, moving smoothly, no strobing.
- No brands, logos, real test names, cartoon characters. American setting (US school, US suburb, dollars).
- **Assets first:** reuse `world/sleep/*`, `world/inv/*`, `world/ten/*`, `world/last/*`, `world/rain.tsx`, `cast/*` (import or
  copy and re-dress); no downloads.
- A full-size frame must render in <= 1.5 s.

## Stills (one PC, one GPU: renders are queued by a lock)
`bash C:/Studio/remotion-tmp/whatif08-still.sh <A|B> <bundle|nobundle> <frame> [frame...]` (half-size PNG in
`videos/08-infinite-luck/stills/luck<X>_<frame>.png`; `bundle` after a code change; env `CAM='{"pos":[..],"look":[..],"fov":40}'` =
debug camera if your dev root supports it). Your dev root `src/devLuck<X>.tsx` registers ONE composition with id `Luck`
covering your segments at their real frame numbers (copy the pattern of `src/devHoleA.tsx`). Never call `npx remotion`
yourself and never raise concurrency. Batch frames: several per call, few calls. Join them with ffmpeg
(`source C:/Studio/Generations/tools/env.sh`) and look critically; iterate until a picky viewer has nothing to say.
Type-check: `npx tsc --noEmit` in `app` (`export PATH="/c/Program Files/nodejs:$PATH"`); ignore errors in files that are not
yours. Check two consecutive frames (N, N+1) of each shot for sparkle in static areas. Do not git commit.

## Report (<= 15 lines)
Shots with frames; weak spots, honestly; frames of the key SOUND events in your segments (clink, swish, confetti, magnifier,
claw machine, bus doors, rain, pigeon); shared-file changes; the path of one contact sheet `stills/luck<X>_sheet.png`
(3-4 frames per shot, frame numbers burned in).
