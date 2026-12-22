# Что уже построено (What If)

Сначала бери готовое и переодевай так, чтобы не узнавалось. Чат ролика читает этот файл перед раскадровкой и называет агентам конкретные папки. Новое — одна строка сюда.

| Мир `app/src/world/` | Ролик `app/src/videos/` | Что есть |
|---|---|---|
| `street3d.tsx`, `rain.tsx`, `zones.tsx`, `grass`, `moss`, `rocks`, `stone`, `terrain`, `crater`, `giants` | `ant`, `ant2` | улица глазами муравья, дождь, макрозоны: трава, мох, песок, камень |
| `inv` | `invisible` | спальня, арена, магазин, Зона 51 |
| `last` | `lasthuman` | пустой город, дом, шоссе |
| `ten` | `tenmil` | грузовик, банк, мойка, мотель, закусочная, автосалон, аэропорт, заправка, дом мамы |
| `sleep` | `sleep` | дом, закусочная, свадьба, класс, старая комната |
| `space` | `space` | станция, шлюз, скафандр `suit60` |
| `hole` | `blackhole` | чёрная дыра — только `gargantua.tsx` (`HoleSky` из `sky.tsx` забраковали: «картинка на фоне»), астероиды, корабль, скафандр |
| `luck` | `luck` | класс, арена, автобус, мастерская, автомат-хваталка в магазине |
| `usb` | `usb` | хранилище `vaultD`, комната, касса, лабиринт, рука крупно `handC.tsx` |
| `death` | `death` | причал, мотель, офис, ломбард, кабинет |
| `vault` | `vault` | банковское хранилище `vaultSet`, реквизит, `extras.tsx` |
| `midnight` | `midnight` | ночная улица, магазин часов, зал электроники, набор мелочей |
| `rewind` | `rewind` | перемотка жизни: гонка, автобус и остановка, гостиная, кухня, офис, праздник, школа, детская |
| `stop` | `stoptime` | квартира, кафе, лаборатория, парк, дождливая улица, грузовик, дверь хранилища; остановленное время: отдельные часы мира `app/src/videos/stoptime/time.ts` |

Люди и существа — `app/src/cast/`: герой `<You>` (есть `invisible`, щёки `cheeks`, маска, возраст, ребёнок), прохожие `<Person>`, `<DogWalker>`, `<Dog>`; муравьи `<Ant>` и `<AntLine>`, `<Antlion>`, `<Centipede>`, `<Bee>`, `<Spider>`,
`<Ladybug>`, инопланетяне `aliens.tsx`, олень `deer.tsx`. Титры — `app/src/videos/invisible/titles.tsx`, `app/src/videos/tenmil/titles.tsx`.
Записанные звуки — `assets/sfx*` (ищет `python ../Generations/tools/audio/find_sfx.py <слова>`). Быстрые стоп-кадры — `app/scripts/vaultStills.mjs`.
Новый голос под готовую картинку без переанимации — `app/src/videos/usb/retime.ts` или `EXT`/`locate` в `app/src/videos/luck/timeline.ts` + `Retimed` в `WiLuck.tsx`.
