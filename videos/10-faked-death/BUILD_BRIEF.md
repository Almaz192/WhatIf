# What If 10 "Faked Death": build brief (2026-12-17)

`<ROOT>` = `C:\Studio`. Read first (only these): `<ROOT>\WhatIf\docs\BRIEF.md` (app, look, render-safety), this file,
`app/src/videos/death/{timeline,cast}.ts`, `<ROOT>\Generations\docs\QA_CHECKLIST.md`. Finished example of the same setup: `app/src/videos/usb/shotsA.tsx`
(shots, cameras, hands, props; copy the helpers into your file).

**Story (73 s, voice approved):** you are thirty-two and successful. A stranger in your car says someone paid him fifty grand to make you have an "accident".
He is an undercover cop. Only three people had your gate code: brother, partner, fiancée. The police fake your death; you watch all three from a motel through
your own security cameras. Everything points at the brother, until the client orders HIS death too. You replay the first morning: at 8 AM, before anyone knows you
are dead, your partner walks in with two coffees, like always... and hands yours to your fiancée. They did it together. You walk in on them with two coffees.
**Tone: an adult, tense thriller; suspicion grows from shot to shot.** No body, no blood, no weapons, nothing that looks like suicide (the car is clearly EMPTY),
no real logos, emblems, brands or letters on jackets. No empty rooms, no flat coloured backgrounds, no half a frame of bare floor: detailed, lived-in places.

## Planted details (must be unmistakable)
- **Two paper coffee cups** (same prop everywhere: `world/ten/street.tsx` CoffeeCup, re-dressed: white cup, dark lid, a coral sleeve): s3a, s3b, s13a, s13b, s15.
- **Your chair / your desk** in the office: the same camel coat or coral mug stands for "you"; s3, s13, s14, s15.
- **Same gate keypad, same framing** for the three suspects (s6b, s6c, s6d): like three mug shots.
- The partner and the fiancée must look innocent and likeable until s13b. In s6 they get no sinister light.

## Screen bands (WiDeath.tsx draws the titles, the captions and the CCTV frame of s13a; you draw no 2D text)
Titles y 235-470 in s1, s2b, s4b, s6b-d, s9a, s9b, s10a; captions y 1420-1530. Keep faces, cups, phone texts inside y 500-1380 in those shots, else y 260-1380; x 70-1010.
Text INSIDE the world is fine: phone messages, keypad digits, the laptop windows.

## Shots (absolute frames; `CUT` in timeline.ts). Hard cuts. Use exactly these cut frames.
| frames | owner | voice | picture |
|---|---|---|---|
| 0-57 s1a | A | What if you had to fake your own death... | NIGHT, river dock, wet ground, mist, city lights far across the water. Frame 0: a nice dark sedan, headlights blazing, EMPTY, is already tipping off the end of the dock; it drops into the black water with a big splash, beams swing down into the water. Dramatic, fast, readable at frame 0 |
| 57-123 s1b | A | to find out who wants you dead? | on the dock: HERO_RICH, alive, collar up, COP half a step behind him; both look at the sinking car; the glow of the headlights under water plays on their faces and dies. By "wants you dead" (93) the hero's jaw sets, eyes narrow |
| 123-217 s2a | B | At thirty-two, you have it all: a fiancée and | sunny morning, front of a handsome modern house with a driveway, a gate and green trees: HERO_RICH comes down the steps, FIANCEE straightens his coat collar by "fiancée" (191); both happy |
| 217-296 s2b | A | a forty-million-dollar security camera company. | THE OFFICE by day: glass walls, skyline, a wall of monitors with camera feeds, shelves with small security cameras; he stands in front of it, proud, hands on the desk; camera glides past the cameras in the foreground |
| 296-392 s3a | A | Every morning, your partner and best friend brings two coffees. | same office, morning: PARTNER walks in through the glass door with two cups, big friendly smile; the hero in his chair looks up, smiles |
| 392-441 s3b | A | One for him, one for you. | close on the desk: two cups land, at 400 his, at 421-429 the second one slides over to the hero's hand. The two cups fill the frame |
| 441-519 s4a | A | Then one night, a stranger gets into your car. | night, inside the same sedan, parked: seen from the dashboard, the hero at the wheel lit by instruments; by "gets into" (482) the back door opens, cabin light, COP slides in behind him; the hero's eyes jump to the mirror |
| 519-612 s4b | A | "Someone paid me fifty grand to make sure you have an accident." | same car: COP leans forward between the seats (his mouth talks on the words, closed at the end), drops a thick envelope of cash on the armrest at "fifty" (541); the hero freezes, shock on a blink at "accident" (593) |
| 612-690 s5a | A | He's an undercover cop who never saw his client. | same car, other angle: COP opens a leather wallet with a plain metal badge (a blank star, no text) at "cop" (629); the hero breathes out, then worry |
| 690-750 s5b | B | But the message had your gate code in it. | close-up: the cop's cheap phone in a hand in the dark car; message from `UNKNOWN`: `GATE CODE 4417` / `MAKE IT LOOK LIKE AN ACCIDENT`; the code line lights up at "code" (731) |
| 750-794 s6a | B | Only three people have it: | the gate keypad of the house (the same gate as s2a), evening: a finger types 4-4-1-7, the keys light, the lamp turns green, the gate starts to slide |
| 794-838 s6b | B | your brother, who's deep in debt, | same framing from the keypad's side: BROTHER at the keypad, nervous look over his shoulder, a bunch of red-stamped bills (unreadable) in his hand |
| 838-912 s6c | B | your partner, who wants to sell the company, | PARTNER at the same keypad, a contract folder under his arm, checks his watch, polite smile |
| 912-993 s6d | B | and your fiancée, who gets your half if you die. | FIANCEE at the same keypad, the ring on her finger visible, a warm smile into the camera; at "die" (980) she turns her head away and the smile fades a little |
| 993-1076 s7a | A | So that night, your empty car goes into the river, | the same night as s1, new angle from low over the water: the car, nose down, slides under; the light glows green under water, then out; rings, bubbles, a hush |
| 1076-1134 s7b | B | and the cop texts back: "Done." | the same cheap phone, in the night dock light: a thumb sends `Done.`; the bubble pops in at 1122, big |
| 1134-1180 s8a | B | From a motel, you watch | a dim motel room (`world/ten/motel.tsx`): HERO_MOTEL on the bed / at the small table behind an open laptop, neon through the curtain, screen light on his face, paper cups of noodles, notes |
| 1180-1222 s8b | B | them through your own cameras. | over the laptop's edge to the screen: three camera windows (house, office, brother's room), his reflection or shoulder at the edge |
| 1222-1292 s9a | B | Day two, your brother breaks into your safe. | a dark study in your house, seen from a camera high in the corner: BROTHER with a flashlight at a wall safe behind a swung picture; at "safe" (1276) it opens, he takes a box |
| 1292-1351 s9b | B | Day five, he sells your watch. | a pawn shop counter (glass case, guitars, clocks on the wall): BROTHER pushes a gold watch to PAWNBROKER, gets a few bills; ashamed look |
| 1351-1413 s10a | B | Day nine, the police are at his door... | night, hallway or porch of a shabby house: COP and two OFFICERS at the door, red / blue light sweeping (smooth, ~1.2 Hz), COP lifts his fist to knock at 1401 |
| 1413-1455 s10b | B | when the client texts again: | COP's fist stops in the air; his jacket pocket glows; he looks down, pulls the phone out |
| 1455-1531 s10c | B | "Fifty more. The brother is asking questions." | the phone close-up: `Fifty more.` at 1459, `The brother is asking questions.` at 1484, both big |
| 1531-1567 s11 | B | It's not him. | the door has opened: BROTHER in the doorway, scared; behind him a wall covered with your photo, a map of the river and red string: he was looking for the truth. COP's shoulder at the edge |
| 1567-1623 s12a | B | So you replay that first morning. | motel, closer than s8a, front: HERO_MOTEL leans to the laptop, presses a key; rewinding light flickers softly (smooth) over his face |
| 1623-1676 s12b | B | Eight a.m. Nobody knows you're dead. | the laptop screen: one window, the office, morning, empty; the clock runs back and stops at `8:00 AM` by 1640 |
| 1676-1768 s13a | A | Your partner walks in with two coffees, like always. | THE OFFICE as the security camera sees it: high in a corner, wide, steady (a slow push), a slightly cold faded grade; morning; PARTNER walks in with two cups, calm, like in s3a; your chair is turned AWAY from us: somebody could sit there but we do not see it |
| 1768-1861 s13b | A | And he hands yours... to your fiancée. | THE TWIST. Full colour, close, at the desk: PARTNER holds out the second cup ("yours" 1789); a woman's hand takes it; your chair turns round and it is FIANCEE (her face clear by 1826), they share a quiet smile. Hold it: 1843-1861 silence, nothing moves but her first sip |
| 1861-1952 s14a | A | That night, they're in your office, signing the sale. | the office at night, city lights, one desk lamp: both bent over a contract, she signs at "signing" (1914), he pours / smiles; an empty office behind them |
| 1952-2036 s14b | A | A hidden phone lights up: "Turn around." | close: PARTNER's jacket on the chair / an open drawer: a cheap phone glows at 1973; he takes it; on it `Turn around.` at 2006, big; behind them, in the dark window, a man's reflection stands in the doorway |
| 2036-2100 s15a | A | And there you are... with two coffees. | from behind the desk (their shoulders soft at the edges) to the door: HERO_RICH in the doorway, backlit by the corridor, a cup in each hand; COP and OFFICERS behind him, soft red / blue on the corridor wall; slow push to his calm, cold face |
| 2100-2196 s15b | A | One for him, one for her. (2143-2196: silence) | at the desk: the hero puts down one cup in front of PARTNER (2113), one in front of FIANCEE (2138); both stare at him, pale, frozen; he only looks; camera settles on the two cups in front with the three faces behind (WiDeath fades the last 8 frames) |

## Owners (one writer per file)
- **A** (Opus): `videos/death/shotsA.tsx`, `world/death/*A.tsx` (officeA, dockA, carA, cupA). Write `cupA.tsx` `<Cup position|matrix scale />` early.
- **B** (Sonnet): `videos/death/shotsB.tsx`, `world/death/*B.tsx`. Write `textPhoneB.tsx` FIRST with `// READY` (~15 min): `<TextPhone position|matrix scale
  title="UNKNOWN" lines={[{text, side:"in"|"out", at}]} f on />`, a plain cheap dark phone, big bubbles (a short line fills the width), no real app; A uses it in s14b.
  The laptop screens (s8b, s12b) show pictures: `staticFile("death/feed_house.png" | "feed_office.png" | "feed_brother.png")`, 16:9; the coordinator replaces the grey
  placeholders with real stills of your scenes, so load them as textures (hold the frame with delayRender).
- Coordinator: `timeline.ts`, `cast.ts`, `WiDeath.tsx`, `Root.tsx`, `devDeathA/B.tsx`, captions, sound.
- Export `shotsA(): Shot[]` / `shotsB(): Shot[]` (tile exactly your frames). Never edit files of finished videos or `engine/*`, `cast/*`: import, or copy into your
  own file and change there.

## Reuse first (no downloads)
cars: `world/ten/arrivalCar.tsx`, `world/last/cars.tsx`; police car and flash `world/ten/street.tsx`; motel `world/ten/motel.tsx`; laptop `world/usb/laptopA.tsx`; hands
`world/usb/handC.tsx` (ALWAYS this hand for close-ups, never macroHandA); desk props `world/ten/evidence.tsx`; house / street `world/sleep/street.tsx`, `world/ten/home.tsx`; rooms
`world/inv/apartment.tsx`, `world/last/home.tsx`; skyline `world/last/{city,tower,sky}.tsx`; water, beach: `<ROOT>\GlitchHistory\app\src\world\{ocean,beach}.tsx` (copy what you need);
night wet ground `world/luck/wetStreetA.tsx`; dark office `world/usb/officeB.tsx`; shelves, counter `world/luck/garageB.tsx`, `world/ten/gas.tsx`, `world/inv/storeProps.tsx`; money `world/ten/money.tsx`.

## Rules (hard)
- **Camera:** front or side, never only from behind; one smooth continuous move per shot, soft ease in / out, no shake; background <= 8 px/frame at 1080 wide
  (s1a may be faster). Never attach the camera to a body / hand / phone.
- **Faces:** an emotion change every few seconds, on a blink; both eyes always equal. No smile without a reason. The hero never speaks. Only COP talks (s4b).
- **Exactly two arms per person**, not crossed by accident; no hands through heads, bodies, desks, cups; feet on the floor; props held, not floating.
- **No flicker:** no coplanar surfaces (offset >= 5 mm), no thin shimmering far lines, nothing random per frame (seed by index), nothing pops in after a shot
  starts, no strobing. Clamp shader math (no NaN).
- Every shot readable on a phone in one second. Full-size frame <= 1.5 s.

## Stills (one PC, one GPU: queued by a lock)
`bash C:/Studio/remotion-tmp/whatif10-still.sh <A|B> <bundle|nobundle> <frame> [frame...]` (half-size PNG `videos/10-faked-death/stills/d<X>_<frame>.png`; `bundle` after a code
change; env `CAM='{"pos":[..],"look":[..],"fov":40}'` = debug camera). Sheet: `bash C:/Studio/remotion-tmp/whatif10-join.sh <A|B> <out.png> <cols> <frame>...`.
Never call `npx remotion` yourself. Batch frames: many per call, few calls; look at one sheet per round, full stills only where in doubt.
Type-check: `npx tsc --noEmit` in `app` (`export PATH="/c/Program Files/nodejs:$PATH"`); ignore errors in files that are not yours. No git commit.

## Report (<= 12 lines)
Weak spots, honestly; frames of the key SOUND events; the path of one contact sheet `stills/d<X>_sheet.png` (3 frames per shot). No code.
