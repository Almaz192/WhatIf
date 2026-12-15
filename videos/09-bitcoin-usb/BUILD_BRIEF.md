# What If 09 "Bitcoin USB": build brief (2026-12-15)

`<ROOT>` = `C:\Studio`. Read first (only these): `<ROOT>\WhatIf\docs\BRIEF.md` (app, look, render-safety), this file,
`app/src/videos/usb/{timeline,cast}.ts`, `<ROOT>\Generations\docs\QA_CHECKLIST.md`. Finished example of the same setup:
`app/src/videos/luck/shotsA.tsx` / `shotsB.tsx` with `world/luck/*` (shots, cameras, hands, props; copy helpers into your file).

**Story (68 s, voice approved):** a man finds a USB stick on a clean night sidewalk, "2016" and random symbols in marker on its
back. The symbols are the password to 3,000 Bitcoin. He hides the trail, waits six months, feels safe, then sees a post: the
old wallet woke up, posted the day he made his first move. Everything is public forever, the coins were stolen in a huge hack,
investigators waited ten years. "And now... the hacker is you." Silence, red and blue light on his face. Tone: thriller with a
little humour; tense, never gory. NO trash / garbage anywhere (the user's decision).

**USB text (exact):** line 1 `2016`, line 2 `K7#W?9X`, hand-written black marker on a light label. Big, sharp, readable.
**Coin:** a plain gold coin with a simple letter "B" (no real Bitcoin symbol). **No** real logos, apps, exchanges, agencies, emblems,
letters on jackets. Moving the money is a visual metaphor only: no interfaces, service names or steps.

## Screen bands (WiUsb.tsx draws the titles, the DAY 1 / MONTH 6 tag, "6 MONTHS LATER", the captions; you draw no 2D text)
Title y 235-560 in s1; the tag top-left y 110-200; captions y 1420-1530. Keep faces, the USB text, the password and the post inside
y 600-1380 in s1, else y 260-1380 and x 70-1010. Text INSIDE the world is fine: the USB label, the laptop screen, the post, "MOM", "ID?".

## Shots (absolute frames; names in `SEG` / `W` of timeline.ts). Hard cuts. Use exactly these cut frames.
| frames | owner | voice | picture |
|---|---|---|---|
| 0-113 s1 | A | What if you found a USB stick... with a Bitcoin wallet on it? | Clean night sidewalk under a streetlamp (`world/sleep/street.tsx` NightStreet, dry). Macro: the dusty USB glints in the lamp light, sharp and readable as a USB at frame 0. By frame ~12 ("found") a hand comes in and snatches it; the camera rises with it (one smooth fast move) to his face in the lamp light by ~75: curious, USB held up near his face |
| 113-208 s2a | A | It's dusty and scratched. On the back, | macro of the USB between his fingers: dust, scratches; a thumb wipes some dust; at "back" (170) it starts to turn over |
| 208-315 s2b | A | in marker, someone wrote 2016... and some random symbols. | the back: `2016` by 224, `K7#W?9X` by 292, both filling the width, held readable >= 60 frames |
| 315-361 s3a | A | You plug it in. It asks | his room at night (`world/sleep/nights.tsx` Bedroom + `study.tsx` StudyDesk + a chair), laptop (`world/ten/home.tsx` Laptop, new screens): the USB slides into the port (side close-up), the screen wakes |
| 361-420 s3b | A | for a password. You type the symbols. | the screen: one plain box PASSWORD; the USB lies / sticks out in the same frame so the viewer connects them; the symbols appear one by one 385-412 and match the label |
| 420-468 s3c | A | Three thousand Bitcoin. | the screen flashes open: a gold coin + `3,000 BTC`, big; slow push-in |
| 468-531 s4 | A | Over a hundred million dollars. | his face in the golden screen light; mouth drops open, both hands to the sides of his head (outside the hair), he rolls back on the chair |
| 531-583 s5 | A | Nobody knows who it belongs to. | he looks at the USB (unplugged, in his hand), then at the dark window; doubt turns into a small sly smile |
| 583-691 s6 | B | But you can't just cash it out. Every exchange asks for your ID. | metaphor, slightly stylised dark set: the gold coin rolls along a counter to a generic cashier window (glass, warm light); at "exchange" (635) a steel grate drops in front of it, at "ID" (675) a red sign `ID?` lights up; the coin bumps and wobbles |
| 691-757 s7a | B | So you get careful. You split it | the coin on a dark glossy plane bursts into hundreds of small coins ("split" 738) |
| 757-850 s7b | B | into hundreds of new wallets. Swap it into other coins. | the small coins drop into hundreds of little glowing boxes in a grid; at "swap" (805) the colours flip in a wave (gold to blue / green / violet) |
| 850-956 s7c | B | Move it again and again, until nobody could ever follow it. | coins of light race through a huge dark maze of nodes and thin paths; each trail fades out behind them; by "follow" (935) it is dark and calm |
| 956-1003 s8a | A | You don't buy anything. | same room, evening: instant noodles from a cup at the desk, worn sneakers on the desk edge or floor visible |
| 1003-1056 s8b | A | You don't tell anyone. Not even your mom. | the phone lights up: `MOM` calling (`world/ten/phone.tsx` "call"); he looks guilty and puts it face down by "mom" (1041) |
| 1056-1135 s9 | A | Six months later, you finally feel safe. | the SAME room on a sunny day (HERO_MONTH6): he leans back on the chair, hands behind his head (outside the hair, elbows out), eyes closed briefly, a real smile |
| 1135-1196 s10a | A | Then you see a post | still leaning back, he picks up the phone and scrolls, relaxed; face 3/4 front |
| 1196-1371 s10b | B | online: "Bitcoin wallet asleep since 2016 just woke up." You check the date. It's six months old. | close-up of the phone in a hand (invented feed app, no logo): posts scroll and stop on one; its text exactly `Bitcoin wallet asleep since 2016 just woke up.` big and readable by 1225; at "date" (1317) the thumb taps the date, which grows: `6 months ago` by 1336 |
| 1371-1406 s11a | A | Posted the day you | his face, phone light from below: the smile dies, eyes go wide (change on a blink) |
| 1406-1442 s11b | B | made your first move. | flash back to s7a: the first gold coin bursting, desaturated |
| 1442-1541 s12a | B | Because bots watch old wallets, 24/7. | the dark maze again from above; hundreds of small round "eye" lights wake one after another and turn to look at one old box |
| 1541-1653 s12b | B | And every move you made is still there. Public. Forever. | every faded trail lights up again, bright and permanent, all lines lead to the hero (HERO_MONTH6) standing tiny in the middle; pull back; at "public" (1613) and "forever" (1643) two more waves of light; he turns around in panic (face visible) |
| 1653-1798 s13 | B | those coins weren't lost. They were stolen, in one of the biggest hacks ever. | 2016: a vault (`world/ten/backroom.tsx` vault door, opened), gold coins stream out through the air like a river; the camera follows the stream (two shots, cut ~1718 at "stolen") into a clean new USB in the hand of a hooded figure, face hidden in shadow |
| 1798-1911 s14 | B | For ten years, the FBI has been waiting for the hacker to move them. | dark office, AGENTS in plain dark jackets around a big screen with a single grey dot in the middle; at "move" (~1895) the dot lights up orange and all heads turn to it, light on their faces. Cut ~1862 to the dot / the faces if it helps |
| 1911-1972 s15 | A | And now... the hacker is you. | his room at night, HERO_MONTH6 alone at the desk, the USB in his hand; he slowly looks up into the lens by "you" (1961); slow push-in |
| 1972-2046 s16 | A | (silence) | same shot, no cut: red and blue light (smooth, ~1.2 Hz, no strobe) sweeps from the window over his face and the wall; behind the curtain 2 dark silhouettes pass; he only swallows, eyes wide, frozen; last 8 frames fade to black (WiUsb draws the fade) |

## Owners (one writer per file)
- **A** (Opus): `videos/usb/shotsA.tsx`, `world/usb/usbStick.tsx` (write FIRST with `// READY`, in ~15 min: `<UsbStick matrix|position,rotation,scale
  clean?={0|1} />`, label text, dust, scratches, the metal plug; B uses it clean in s13), `world/usb/*A.tsx`.
- **B** (Sonnet): `videos/usb/shotsB.tsx`, `world/usb/*B.tsx` (`coinB.tsx`: the gold "B" coin; write it FIRST with `// READY`, A uses `<GoldCoin>` on the
  laptop screen only if handy).
- Coordinator: `timeline.ts`, `cast.ts`, `WiUsb.tsx`, `Root.tsx`, `devUsbA/B.tsx`, captions, sound.
- Export `shotsA(): Shot[]` / `shotsB(): Shot[]` (tile exactly the frames above). Never edit files of finished videos or `engine/*`, `cast/*`: import, or copy
  into your own file and change there.

## Rules (hard)
- **Assets first:** reuse `world/sleep|ten|inv|luck|hole`, `cast/*`. No downloads.
- **Camera:** front or side, never only from behind; one smooth continuous move per shot, soft ease in / out, no shake; background <= 8 px/frame at
  1080 wide (the hook and macro flights may be faster). Never attach the camera to a body / hand / phone.
- **Faces:** an emotion change every few seconds, on a blink; both eyes always equal (never `peek`). No smile without a reason. The hero never speaks:
  no talking mouth.
- **Exactly two arms per person**, not crossed by accident; no hands through heads, bodies, desk or props; feet on the floor; props held, not floating.
- **No flicker:** no coplanar surfaces (offset >= 5 mm), no thin shimmering far lines (paths wide enough: >= 3 px at 1080), nothing random per frame (seed by index),
  nothing pops in after a shot starts, no strobing. Clamp shader math (no NaN).
- Every shot readable on a phone in one second. Full-size frame <= 1.5 s: instance the coins / boxes / lights.

## Stills (one PC, one GPU: queued by a lock)
`bash C:/Studio/remotion-tmp/whatif09-still.sh <A|B> <bundle|nobundle> <frame> [frame...]` (half-size PNG `videos/09-bitcoin-usb/stills/usb<X>_<frame>.png`;
`bundle` after a code change; env `CAM='{"pos":[..],"look":[..],"fov":40}'` = debug camera). Sheet: `bash C:/Studio/remotion-tmp/whatif09-join.sh <A|B> <out.png> <cols> <frame>...`.
Never call `npx remotion` yourself. Batch frames: many per call, few calls; look at one sheet per round, full stills only where in doubt.
Type-check: `npx tsc --noEmit` in `app` (`export PATH="/c/Program Files/nodejs:$PATH"`); ignore errors in files that are not yours. No git commit.

## Report (<= 12 lines)
Weak spots, honestly; frames of the key SOUND events; the path of one contact sheet `stills/usb<X>_sheet.png` (3 frames per shot). No code.

# Draft 2 (2026-12-16): the user's feedback and two new owners
The picture stays in the **draft 1 frames** (timeline.ts / words.json of voice v1); the coordinator re-times it to the new voice in WiUsb. Use the same
frame numbers as in the table above. New owners, one writer per file; all other files are read-only (shotsA.tsx is being edited by the coordinator):
- **C** (hook, s1, 0-113): `videos/usb/hookC.tsx` (exports `hookC(): Shot[]`, tiles exactly 0-113), `world/usb/handC.tsx`.
- **D** (vault, s13, 1653-1798): `videos/usb/vaultShotsD.tsx` (exports `vaultShotsD(): Shot[]`, tiles exactly 1653-1798), `world/usb/vaultD.tsx`.
Stills: the same script with your letter C / D. The sound is not yours.
