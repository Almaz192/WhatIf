# What If: производственный набор канала

> **Чаты открывай не в этой папке, а в `../Generations`** — там менеджер, общие правила и установка (скилл `setup`).

Канал «Jacob's Clips» (@JacobClips9): вертикальные шортсы «What if …?» — любопытство, напряжение, поворот в конце, простые слова. С людьми — **по-русски**.

## Что читать (и ничего сверх этого)
| Кто | Файлы |
|---|---|
| Чат ролика | `../Generations/docs/OWNER_RULES.md`, `../Generations/docs/BUILD_RULES.md`, [docs/DECISIONS.md](docs/DECISIONS.md), [docs/PACK.md](docs/PACK.md); перед черновиком `../Generations/docs/QA_CHECKLIST.md` |
| Агент | [docs/BRIEF.md](docs/BRIEF.md) + его задание |
| Движок, проверки кадров, склейка рендера | ещё [docs/ENGINE_NOTES.md](docs/ENGINE_NOTES.md) |

`docs/archive/` — старая история, не читать. Куда записывать новое — таблица в конце `../Generations/docs/OWNER_RULES.md` (история одного ролика — в `videos/<NN-slug>/README.md`).
Порядок работы — как в скилле `generations-short` (`../Generations/.claude/skills/generations-short/SKILL.md`), кроме стиля героев.

## Карта папок
| Папка | Что внутри |
|---|---|
| `app/` | проект Remotion: `src/engine`, `src/cast` (3D-люди и существа), `src/world`, `src/videos/<id>`, `scripts/` |
| `videos/<NN-slug>/` | сценарий, раскадровка, голос, звук, рендеры, история ролика |
| `reference/` | лист стиля и оформление канала (картинки только на компьютере Алмаза; образец людей — `app/src/cast/`) |
| `assets/` | записи звуков `sfx*`, модели, `LICENSES.md` |
| `tools/` | `env.sh` (`source tools/env.sh` перед рендером), `audio/`, `qa/`; голос, субтитры и распознавание — в `../Generations/tools` |
