# What If 14 — «What If You Could Rewind Your Life?» — перемотка жизни, как в гонках: исправил все ошибки и потерял лучшего друга; выбирает ошибку обратно. Делает: чат ролика (morningchel228), 2026-12-22

- **Код:** `app/src/videos/rewind/` (`WiRewind.tsx`, `timeline.ts` — всё от слов, `cast.ts`, `act.tsx`, `ui.tsx` — полоса BORN…NOW, голубой край, заголовок,
  субтитры; `shotsA/B/M.tsx`), места и предметы `app/src/world/rewind/` (`a-*` — гонка, остановка, автобус, шнурок; `b-*` — гостиная, офис, детская, праздник, дом;
  `button.tsx`, `m-press.tsx` — кнопка и рука). Вход для рендера — `app/src/entryRewind.tsx` (в `Root.tsx` не добавлен), кадры — `app/scripts/rewStills.mjs`.
- **Проверки:** `app/scripts/rewQA.mjs coplanar|flicker` (кадры), `tools/qa/rewind_qa.sh <видео> <папка>` (готовый файл).
- **Перемотка** = функция времени сцены `rewT` (act.tsx): та же сцена назад при стоящей камере. Окна перемотки — `REWINDS` в `timeline.ts`.
- **Звук:** `tools/audio/sound_rewind.py`; записи — `assets/sfx_rewind` (Pixabay, `SOURCES.txt`) и `assets/sfx_mid`. Перемотка звучит как те же записи задом наперёд.
  Музыка: `00s_mix_rockchic` (планы 1–20, её последний аккорд на «showed up»), тишина на звонке, `theme_mix_discover` (23–34, до-мажорный аккорд закрывает ролик).
  Кадры событий для звука — `audio/events.json`.
- **Субтитры:** `captions/groups.txt` → `make_captions.py --manual`.
