# What If 19: звук (палитра и сведение, 2026-12-30)

Палитра: `WhatIf/assets/sfx_touch/` (217 wav, 48 кГц, настоящие записи; источники в `WhatIf/assets/LICENSES.md`).
Одиночные звуки моно, пик −3 dBFS; воздух, вихрь и фоны стерео; фоны тише (−6…−10 dBFS).
`{1..4}` — варианты, соседние удары берут разные файлы. Привязка по `W.*` / `CUT.*` из `app/src/videos/touch/timeline.ts`.
На слух не проверено: форма волны, спектрограммы, распознавание речи (английской речи в фонах нет).

## Живой фон
| Где | Файлы |
|---|---|
| Комната на закате, h1–i1 | `amb_room_birds` (петля 15 с) + `amb_room_clock` очень тихо (часы слышны в паузах) |
| Траттория, r1–g4 | `amb_trattoria_1` (62 с, тихие голоса и посуда) + `amb_oven_fire` + `amb_candle` у стола; `amb_trattoria_2` запасной |
| Чёрная книжка, b1–e5 | зал «уходит»: `amb_trattoria_1` гаснет на b1 и возвращается на c1 (задуманный провал); остаются огонь и `rumble_low` |
| Дверь и улица, g3–s4, s6 | `amb_street_quiet` (или `amb_street_evening` с дальними машинами); в s3–s4 зал под low-pass |

## Как собирать вихрь (слои; у каждой книги свой характер)
Общий костяк: удар касания → `whoosh_*` → 2–3 шелеста в разное время и панораме → хлопки страниц `page_snap_*` → воздух.
| Книга | Характер | Файлы |
|---|---|---|
| Хук (большой) | всё разом, самый плотный | `page_riffle_1`, `page_flutter_3`, `page_fast_1`, `wind_swirl_1`, `whoosh_deep_2`, `paper_toss_2` |
| Математика | быстрые тетрадные листы | `page_fast_2`, `page_flip_{1..5}`, `page_snap_{1..3}`, `page_flutter_1`, скорость +10 % |
| Карате | резкие хлёсткие удары бумаги | `page_flutter_2`, `whoosh_swish_{1..4}`, `page_sweep_{1,2}`, `cloth_{4,5}` |
| Дневник | лёгкая, мягкая | `page_flip_{6,7,8}`, `page_snap_{4,5}`, `page_flutter_5`, скорость +20 %, −3 дБ |
| Словарь | тяжёлые толстые страницы | `page_riffle_{2,3}`, `page_flutter_4`, `wind_swirl_2`, скорость −10 % |
| Чёрная книжка | низкая и тревожная | `page_flutter_{3,4}` −25 % скорости, `page_riffle_4`, `paper_spin_1`, `wind_gust_1`, `whoosh_deep_{1,3,4}`, `rumble_low` |

## Шот → звуки
«≈» — сколько событий набирается в шоте.

| Шот | Слово или событие | Звуки | ≈ |
|---|---|---|---|
| h1 | кадр 0, ладонь на книге, вихрь; волосы и бумаги на столе; глаза | `hand_on_book_1`, `whoosh_deep_2`, вихрь «хук», `paper_toss_1`, `paper_swoosh_1`, `cloth_1`, `gasp`, `chair_creak_1` | 14 |
| h2 | `touching`: крупно ладонь, страницы из-под пальцев | `tap_cover_1`, `hand_on_book_2`, `page_sweep_3`, `page_flip_9`, `page_snap_1`, `whoosh_1` | 6 |
| m1 | `touch#1` тычет пальцем; сонный; вихрь формул; `open#1` книга закрыта; глаза распахнулись | `tap_finger_1`, `exhale_1` (скука), `chair_creak_3`, вихрь «математика», `pencil_write_1`, `whoosh_2`, `gasp` (тихо) | 10 |
| m2 | `math#2` лист в формулах, точка | `pencil_write_{2,3}`, `scribble_1`, `pencil_dot_1`, `page_flip_2`, `sigh_short` | 6 |
| k1 | `karate` касание, схемы, руки в стойку | `tap_finger_2`, вихрь «карате», `cloth_{4,5,7}` на руки, `sleeve_quick`, `chair_scrape_1` | 9 |
| k2 | `break` замах, `desk` удар; щепки, карандаши, пыль; взгляд на руку | `whoosh_swish_1`, `desk_break_1`+`desk_break_2`+`hit_stone`, `desk_debris`, `wood_crack_{1..4}`, `wood_fall_{1..3}`, `pencils_fall_1`, `pencils_roll`, `pencil_fall_{1,2}`, `gulp` | 17 |
| d1 | `diary` палец на дневнике с замочком; розовые страницы | `latch_{1,2}`, `tap_finger_3`, `diary_flap`, вихрь «дневник», `wood_crack_2` (стол оседает) | 9 |
| d2 | `wish`/`hadnt`: ужас, отдёргивает руку, вытирает о свитшот | `gasp`, `accent_record_scratch` (мем 1), `cloth_grab`, `cloth_{2,6}`, `chair_move_1`, `latch_3`, `page_flip_7` | 8 |
| i1 | `italian#1`: словарь, рисунки (сыр, лимон, скутер) | `book_heavy_drop`, `tap_cover_2`, вихрь «словарь», `page_close_1` | 8 |
| r1 | траттория; жесты щепотью; повар перестаёт писать; шнурок | `cup_saucer`, `glass_tink`, `fork_plate_1`, `chair_creak_2`, `sleeve_quick`, `cloth_3`, `scribble_2`, `pen_click`, `plate_down` | 10 |
| r2 | `cries`: слёзы, рука на сердце, колпак дрожит | `chef_sniff_1`, `chef_cry_{1,3}`, `cloth_4` (рука на сердце), `chef_cry_2` | 5 |
| n1 | стопка тарелок, ест, сыр тянется | `plate_stack_{1,2}`, `bite_crust_1`, `cheese_stretch_{1,2}`, `chew_{1,2,3}`, `plate_clink_1`, `chair_creak_4` | 10 |
| n2 | мужчина встаёт, идёт мимо в пальто | `chair_move_2`, `coat_flap_1`, `coat_swish`, `step_man_{1..5}`, `plate_clink_2` | 9 |
| n3 | `falls`: книжка шлёпается у кроссовка | `coat_swish`, `whoosh_3`, `notebook_slap_1`, `hit_heart` (тихо), `step_man_{6,7}` | 6 |
| p1 | `pick` нагибается, берёт, поднимает руку вслед | `chair_creak_1`, `cloth_2`, `notebook_pickup_1`, `cloth_7`, `step_man_8` | 5 |
| b1 | `touched`: свет гаснет, рука на книжке, страницы лезут | `riser_cymbal` → `hit_piano_low`, `whoosh_deep_3`, `hand_on_book_3`, `page_snap_2` | 6 |
| b2 | `italian#3`: итальянский почерк крупно | `page_flip_6`, `pencil_write_4`, `hit_heart` | 3 |
| e1 | вихрь в темноте, страх в глазах | вихрь «чёрная книжка», `whoosh_deep_1`, `gasp`, `heartbeat_slow` с этого шота | 7 |
| e2 | `name`: портреты и имена | `page_flip_{3,4}`, `page_sweep_4`, `scribble_3`, `hit_fist_low` | 5 |
| e3 | `bank`/`robbed`: фасады зачёркиваются | `page_sweep_5`, `scribble_{1,2,3}` на каждый крест, `hit_door_boom` | 5 |
| e4 | `money`: рисунок бочки → настоящая бочка с купюрой | `page_flip_5`, `pencil_dot_2`, `whoosh_4`, `hit_stone` (низко), `wood_crack_3` | 5 |
| e5 | `tony`: крестик под столом → свежая плитка → ноги вверх | `scribble_2`, `hit_thunder` (коротко, −6 дБ), `chair_creak_{3,4}`, `cloth_5`, `gulp`, `whoosh_swish_2` | 7 |
| c1 | `comes`: тень на стол, ботинки встают | `step_man_{1..4}`, `step_shoe_7` (последний с упором), `coat_swish`, `hit_heart` | 7 |
| c2 | `did`/`read#2`: спокойный, говорит | `coat_swish`, `chair_creak_1`, `hit_piano_low` (тихо) | 3 |
| c3 | `i`: протягивает книжку двумя руками | `cloth_1`, `notebook_pickup_2`, `chair_creak_2`, `gulp` | 4 |
| c4 | `truth`: честные глаза, кивок | `cloth_4`, `exhale_2` (тихо) | 2 |
| c5 | `do`/`italian#4`: наклоняется; повар замер с тарелкой | `chair_creak_3`, `cloth_6`, `plate_clink_3` (и тишина), `riser_violin` тихо под конец | 4 |
| c6 | `no` | `glass_tink` очень тихо, `heartbeat_slow` (ближе) | 2 |
| c7 | `lie`: повар опускается за прилавок | `accent_slide_down` (мем 2, −10 дБ), `cloth_3`, `plate_down`, `plate_clink_4`, `wood_crack_4` | 5 |
| g1 | `smiles` | `cloth_7`, `hit_heart` | 2 |
| g2 | `takes`: берёт книжку | `cloth_grab`, `notebook_pickup_1`, `coat_swish` | 3 |
| g3 | `walks`/`door`: идёт к стеклянной двери | `step_tile_{1..6}`, `coat_flap_1`, `chair_creak_4` | 8 |
| g4 | `breathe`/`again`: обмякает, выдыхает | `sigh_relief`, `chair_creak_2`, `cloth_2`, `exhale_3` | 4 |
| s1 | `then`/`stops`: рука на ручке замирает | `door_handle_1`, `door_creak` (обрывается), `step_tile_7`, тишина | 4 |
| s2 | из-за плеча: лицо в тёмном стекле | `hit_piano_low`, `door_handle_4` (ручка отпущена наполовину) | 2 |
| s3 | `just#2`/`italian#5`: с улицы через стекло | `amb_street_quiet`, `wind_gust_2` (тихо) | 2 |
| s4 | `hai…slacciata` | только фон и голос; `heartbeat_slow` обрывается | 0 |
| s5 | `look`: глаза и голова вниз | `cloth_6`, `chair_creak_1`, `gulp` | 3 |
| s6 | `shoe`: отражение, глаза мужчины | один `hit_heart` на `shoe`, жёсткий конец; после реплики ничего (§6) | 1 |

Всего ≈ 225 событий вместе со слоями вихря; при сведении можно прореживать до 180–200.
Ещё про запас: `door_bell_{1,2}`, `door_bell_shop`, `door_handle_{2,3,5}` (если дверь откроют), `step_shoe_{1..6}`, `step_tile_8`,
`fork_plate_2`, `plate_clink_5`, `plate_stack_3`, `bite_crust_{2,3}`, `chew_4`, `chef_wail`, `chef_sob`, `chef_cry_4`,
`chef_sniff_{2,3}`, `book_close`, `notebook_slap_{2,3}`, `desk_break_3`, `whoosh_{5..8}`, `tap_finger_4`, `tap_cover_{3,4}`.

## Этап 2: сведение (`tools/audio/sound_touch.py`)
Одна команда из `WhatIf/`: `python tools/audio/sound_touch.py` (до неё `source ../Generations/tools/env.sh`).
Кадры `W` / `CUT` / `TOTAL` каждый раз берутся из `timeline.ts`; события повторяют моменты из `shots_home/table/man.tsx`.
Выход: `mix.wav`, `music.wav`, `sfx.wav` (эффекты + фоны), `stems/`, `cues.txt` (уровни по шотам, все события).
Голос записан (Mike Mills): `mix.wav` полный, −14 LUFS. Без `voice/voice.wav` скрипт сводит с заглушкой из розового шума.

## Музыка (из `Generations/assets/music`)
| Часть | Трек | Как звучит в ролике |
|---|---|---|
| h1 → `hadnt`, i1 → `touched` | `toon_ins_sneaky` (петля 5 тактов) | обрыв под скрип пластинки, возврат на словаре |
| `touched` → `s1` | `horror_pixabay_anomaly` с 22 с (+6 дБ на 1,4 кГц) | дыры на «Tony» и на «No» / «That's a lie», после «again» почти уходит |
| с `s1` | без музыки | огонь, стекло, улица |

Музыкальная шкатулка (`horror_pixabay_musicbox`) не взята: по описанию это минорная «creepy music box».
`theme_mix_discover` — тёплый и с надеждой, не загадочный. `20s_ins_minimal` — рваный по громкости.
`toon_ins_sneaky` звучал уже 8 раз — это минус.

## Второй проход (2026-12-30): под собранные шоты
Моменты действий прописаны в `effects()` и `beds()` от `W` / `CUT`. Таблица «шот → звуки» выше — план этапа 1; как есть на самом деле — `cues.txt`.
- Тишины: после `W.tony+12` гул и сердце садятся; на `W.stops` всё смолкает (зал уходит, огонь и свеча на −9…−10 дБ), сердце не возвращается.
- Зал: гул затихает, пока мужчина подходит (c1), возвращается на «You can breathe again».
- s3: улица под low-pass и далёкая машина. s4: почти тишина. s6: низкий удар на склейке, обрывается концом ролика.
- Взято из соседних папок: `PX30_suction_pop` (вместо поцелуя пальцев), `PX29_leather_stretch`, `PX22_light_switch`, `PX30_car_modern_away`, `sfx_mid/px_ding_0`.
- Не нашлось: настоящий «поцелуй пальцев» (стоит чпок присоски) и мужское «hey» (только взмах рукава: второй голос спорил бы с диктором).

## Последний проход (2026-12-30): настоящий голос, 1858 кадров
| Стем | LUFS |
|---|---|
| голос | −14,4 |
| эффекты | −24,0 |
| фоны | −35,3 |
| музыка | −30,9 |

`mix.wav`: −14,0 LUFS, пик −1,9 dBTP; все 182 слова громче фона минимум на 6 дБ (`word_margins.py`), `splice_check.py` чисто.
- Защита слов в три шага: полоса речи у эффектов, потом эффект целиком, и только потом фон с музыкой на одно слово (до 5 дБ).
- Фейдер диктора (только вниз, `voice.wav` не меняется): общий потолок на громких строках, ниже от «Then he stops» до итальянской фразы.
- s3b: скрип стула, свитшот, тихий выдох. Улица и машина только в s3.
- `heard_words.py`: «Hai» модели не узнают (итальянское слово, фон его не закрывает); «robbed» в проходе по всему файлу слышится как «rocked».

## Чего не нашлось
- Настоящего «сыра, который тянется»: вместо него два тихих `cheese_stretch` (мокрое хлюпанье).
- Укуса именно пиццы: `bite_crust` — хрустящий хлеб.
- Цельной записи «вихрь из сотен страниц»: собирается слоями (таблица выше).
- Касания пальцем бумажной обложки: `tap_finger` (палец) и `tap_cover` (тетрадь об пол, стук по дереву).
- Плач повара — неречевой мужской плач актёра, без итальянского.
