# 18 · What if you could talk to animals?
Сценарий-идея Devokrite (2026-12-30). Делает: Devokrite, чат «WhatIf18 · Talk to animals». Первый в очереди из трёх.

- 2026-12-30: сценарий v2 и что изменено — `SCRIPT.md`; голос Mike Mills, один дубль, 1086 кредитов, 63,0 с (бесплатный тариф: перед монетизацией нужна платная лицензия). Ролик 1912 кадров, 39 планов: `shotlist.md`.
- Рендер (Devokrite через менеджера, 2026-12-30): обычная скорость: `--concurrency=2`, без пауз между частями, `gpu_guard.ps1 -Hot 80 -Cool 72`; битый кусок переснять с `--concurrency=1`. Щадящий режим — только если компьютеру плохо.
- Картинка: `app/src/videos/animals/`, кадры в `timeline.ts`, шоты в `shots_*.tsx`; места `app/src/world/animals/`, звери `app/src/cast/animals/`. Весь ролик: `app/src/dev18all.tsx`, композиция `V`.
- Стоп-кадры: `app/scripts/an18Stills.sh M <лист.jpg> <кадры>`; проверки `app/scripts/an18QA.sh M coplanar <кадры>`, `tools/qa/an18_qa.sh <видео> <папка>`.
- Рендер: `app/scripts/an18Render.sh <папка>` (11 частей, около 30 минут); только изменённое: `RANGES="72-136 554-589" bash scripts/an18Render.sh <новая папка>`. Склейка со звуком: `python tools/qa/an18_join.py <метка> <папка> [<новая папка>]`.
- Звук: `tools/audio/sound_animals.py`, что где звучит: `audio/cues.txt`; музыка `toon_ins_sneaky` и `horror_pixabay_theremin` из библиотеки, источники звуков в `assets/LICENSES.md`.
- Улики для внимательных: камни под шерстью (16,3 с), пёс пятится к двери за спиной героя (52–55 с), колокольчик (54,3 с).
- 2026-12-30: **черновик 1** — `out/whatif18_draft1_phone.mp4` (63,7 с, 17,7 МБ, −14,1 LUFS, пик −1,7 дБ) и `out/WhatIf18_TalkToAnimals_draft1.mp4` (1080×1920, 74 МБ, только на компьютере Devokrite). Проверено: склейки, мигание, скорость, яркость, запас вокруг слов, первый зритель. После первого зрителя исправлены планы 2, 5, 7, 9, 11, 35. Звук на слух никто не проверял, только измерения.
- Части рендера: `<ROOT>/remotion-tmp/whatif18-r1`, поверх них `whatif18-r2`, затем `whatif18-r4` (в таком порядке для `an18_join.py`).
- Свечение `<Halo>` из `world/unrob/bank.tsx`: прозрачность `k` держать постоянной, гасить цветом. С меняющейся `k` соседние кадры мигают (две вкладки рендера помнят разную прозрачность).
- Перед публикацией: голос записан на бесплатном тарифе ElevenLabs, нужна платная лицензия.
- **Вышел 2026-12-30** на Jacob's Clips: https://www.youtube.com/shorts/027-O6wZ35w («What If You Could Talk to Animals?», 64 с).
