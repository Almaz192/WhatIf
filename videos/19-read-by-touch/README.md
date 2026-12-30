# 19 · What if you could read any book just by touching it?
Сценарий-идея Devokrite (2026-12-30). Делает: Devokrite, чат «WhatIf19 · Read by touch». Второй в очереди из трёх.
- 2026-12-30: сценарий v2 (два круга проверки на слух), раскадровка `shotlist.md`, задания агентам `BRIEF.md`. Голоса пока нет: `voice/words.json` — оценка из `voice/estimate.py` (≈ 70 с), вся картинка привязана к словам (`CUT`, `W`), поэтому после записи хватит заменить этот файл и пересобрать субтитры (`captions/build.sh`).
- 2026-12-30: голос Mike Mills, один дубль, 1090 знаков (бесплатный тариф: перед публикацией нужна платная лицензия). `voice/build_voice.sh`: паузы по драматургии, atempo 1.04, `words.json`; 61,3 с. Ролик 1858 кадров, 43 шота (к плану добавлены e6 и s3b).
- Звук: `tools/audio/sound_touch.py` (`audio/README.md`). Рендер: `render19.sh part 0 end`, затем `join draft1`. Музыка: `toon_ins_sneaky` до касания блокнота, `horror_pixabay_anomaly` после, в финале музыки нет.
