# What If 05 "No Sleep" — draft 2 (owner notes on draft 1, 2026-12-09)

Read first: `BUILD_BRIEF.md` (same engine, cast, rules, checks) — everything there still holds unless changed here.

## What changed
- **Voice v2** (`voice/words.json`, 66.0 s): the old audio is kept everywhere except:
  - a new montage: "You learn guitar. You study all night and ace every exam. You binge every show, learn to cook every
    dish... and you get ripped." (reading dropped, "ripped" moved LAST);
  - a new beat: "Every goal, checked. You're rich. You're happy." after "Your wife doesn't wake up once.";
  - cut: "Yes or no?" (the streetlights line stays).
- **Two time bases.** Draft-1 shots stay in v1 time (`timeline.ts`, frozen — do not edit it), and `WiSleep.tsx` moves
  them with `MAP` in `timeline2.ts` (+0 hook, +60 diner..baby, +165 goodnight..D14 incl. the streetlights,
  +139 "Follow for more"). **New shots are written in v2 time** (`timeline2.ts`: `SEG2`, `W2`, `TOTAL` = 2018).
- **Header on top for the whole video** (coordinator, `WiSleep.tsx`): title "WHAT IF YOU NEVER SLEPT?" at y 92–160
  and a counter "AGE 20 · AWAKE 175,200 h" at y 178–240 (1080×1920). At the end the question titles take
  y 300–830 and a "FOLLOW FOR MORE" sign y 1420–1560. Pop titles moved to y 330+. Captions sit at y ~1430–1510.
  **Keep faces out of y 80–250 (all shots)**.

## Owners (v2 frames)
| Part | Frames | Owner | File |
|---|---|---|---|
| Hook re-staged: A3, A4a, A4b — couch + burglar in ONE wide frame | 128–305 (same in v1 and v2) | A | `shotsA.tsx` |
| New montage: guitar → study/exam (sleepy class) → binge → cook → ripped | 408–658 | B | `shotsB2.tsx` |
| New: "Every goal, checked. You're rich. You're happy." | 959–1064 | C | `shotsC2.tsx` |
| New sad final shot (replaces A15) | 1900–2018 | A | `shotsA2.tsx` |
| Header, counter, titles, Follow sign, captions, timeline, mapping | all | coordinator | `WiSleep.tsx`, `timeline2.ts` |
| Sound: re-mix on v2 + very quiet sad night ambience music bed | all | sound agent | `tools/audio/*_sleep*` |

## v2 word frames (start frames, 30 fps)
learn 418, guitar 423, study 448, all 457, ace 483, exam 503, binge 527, show 547, learn 568, cook 576, dish 594,
and 612, get 631, ripped 639 (ends 652) · four 666 · marry 781 · daughter 814 · once 945 (ends 955) ·
every 970, goal 974, checked 993, rich 1019, happy 1041 (ends 1053) · but 1069 · monday 1300 · tuesday 1334 ·
(streetlights 1349–1432) · sleep 1438 · seventy 1531 · twenty-three 1678 · alone 1730 · for you 1778 · long 1819 · day 1828 ·
years 1876 (ends 1887) · would 1904 · give 1923 · sleep? 1932 (ends 1941) · follow 1959 · more 1967 (ends 1973) ·
fade to black 1992–2012 · TOTAL 2018 (67.3 s; the owner chose to keep the streetlights line over the 65 s limit).

## Heat rule (owner's PC overheats and switches off)
**No video renders by agents.** Stills only: `npx remotion still ... --scale=0.5`, ONE at a time, `sleep 20` between
stills, never several in parallel. Bundle into your own `$STUDIO_TMP/whatif05-<you>-bundle`.

## Events for the sound agent
Append your new sound events (v2 frames) to `audio/EVENTS.md` under a heading `## Draft 2 — <part>`.
