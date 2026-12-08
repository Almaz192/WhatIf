# What If 03 — "What If You Were the Last Human on Earth?" (сценарий, 2026-12-02)

Владелец прислал сценарий-сценку «BRO, WHAT ARE YOU DOING?» (2026-12-02): «что хочешь делай, если что-то не нравится —
исправь, есть идеи — добавь, главная идея описана». Исходник — в сообщении владельца (Jake смотрит рилс про последнего
человека на Земле, критикует, утром сам остаётся один, всё делает «идеально», но ему скучно, ИИ-ассистент бесполезно
бодр, Jake повторяет ошибки парня из рилса; камера отъезжает — история Jake сама рилс в телефоне другого парня:
«Bro… I'd do it perfect.»).

## Что я поменял и почему
1. **Название — «What If You Were the Last Human on Earth?»** (правило канала: название и первая фраза начинаются с
   «What if»). «BRO, WHAT ARE YOU DOING?» — рабочее название сценки; первая фраза ролика — вопрос диктора из рилса.
2. **Диктор рилса — наш голос канала (Mike Mills):** Jake смотрит What If — шутка «изнутри», а финал-петля замыкается
   на зрителе, который тоже сейчас смотрит рилс.
3. **Формат меняется:** раньше в What If говорил только диктор; здесь сценка с репликами — 5 голосов (диктор рилса,
   Jake, ИИ, парень из рилса, мальчик в конце). Голоса: Mike Mills; Jake — Andrew (разговорный, 20 лет); ИИ — Veda Sky
   (бодрая, с «машинным» краем); парень из рилса — Grey; мальчик — Arthur.
4. **Сокращено до ~60 с:** убрана вторая реплика ИИ из-за закрытой крышки («you haven't left the house in nine days»);
   остальное оставлено — шутки работают. Повтор «nearby restaurants» — главная добивка, его держим.
5. Бренды только в голосе (Lamborghini); на экране суперкар без логотипа, ИИ-ассистент выдуманный, без логотипа.
   Авария без травм: подушка безопасности, Jake цел.

## Текст v1 (реплики по ролям)
```
NARRATOR (reel): What if you were the last human on Earth?
NARRATOR (reel): Day one: he eats every ice cream in the mall.
JAKE: Bro... the power's gonna die. That's what you grab first?
NARRATOR (reel): Day three: he takes a Lamborghini...      [crash, airbag]
JAKE: Nah. Nah!
REEL GUY: I can't do this...
JAKE: Water. Food. Power. It's not that hard. I'd do it perfect.      [sleeps; morning, total silence]
JAKE: ...Hello?      [the window: empty street]
JAKE: Okay. Just like I said.
JAKE: Water. Cans. Nothing that rots.
JAKE: Power dies tonight. So I bring my own.      [the city goes dark block by block, his house glows]
JAKE: Day two. Still got lights. Too easy.      [days later, bored on the couch]
JAKE: ...Now what?
JAKE: Is anyone else alive?
AI: Great question! Here are five ways to make new friends! Number one: join a local club!
JAKE: Everyone is gone.
AI: I'm sorry to hear that! Would you like some nearby restaurants?      [he closes the laptop; the mall]
JAKE: Just one.      [the Lamborghini, the same lamp post, airbag]
AI (phone): It looks like you've been in an accident! Would you like some nearby restaurants?
JAKE: ...Bro.      [pull back: it's a reel on another boy's phone]
BOY: Bro... I'd do it perfect.      [black]
```

## Диалог v2 (2026-12-02), 57.5 с
v1 вышел 71.9 с — длиннее 60. В v2 убраны «JAKE: Okay. Just like I said.» и «AI: Number one: join a local club!»
(ИИ сразу «Great question! Here are five ways to make new friends!» — шутка та же), паузы между репликами ужаты,
atempo 1.05. Реплики из телефона и ноутбука — с «динамиком». Файл `voice/dialogue_v2.wav`, тайминги реплик
`voice/lines_v2.json`, превью `voice/dialogue_preview_v2.mp3`.

## Версия 3 (2026-12-04): новый хук, Jake один уже на 10-й секунде
Владелец ещё раз прислал идею (2026-12-04): «поработай сам, очень хорошо подумай над хуком».

**Что было плохо в v2:**
- Рилс и комментарии Jake шли 23 с, Jake оставался один только на 23-й секунде.
- В первые 5 с было три «героя» сразу: «you» диктора, «he» из рилса и Jake. Непонятно, за кем следить.
- Первая фраза «What if you were the last human on Earth?» — тема, которую все уже слышали.

**Что сделано в v3:**
- Говорит диктор канала, чистым голосом. Его «you» — это Jake, наш герой. Рилс на телефоне идёт без диктора, только
  картинка и звуки.
- Предпосылка («смеялся над последним человеком → проснулся сам последним») укладывается в первые 10 с.
- «the next one» заранее готовит петлю: мальчик в конце — следующий.
- Вернул ИИ-шутку «Number one: join a local club!» — она есть в идее владельца, а время теперь позволяет.

**Голос:**
- Новый дубль только для двух фраз диктора: Mike Mills, 1 дубль, 115 кредитов.
- Всё остальное — реплики из `dialogue_v1.wav`, склеены по паузам.
- Скрипт сборки — `voice/assemble_v3.py`. Файлы: `voice/dialogue_v3.wav` (50.9 с, atempo 1.05), `voice/lines_v3.json`,
  превью `voice/WhatIf03_LastHuman_dialogue_v3.mp3`.
- Распознавание: все слова целые.

### Варианты хука (выбран 1)
1. **«Следующий»** — в v3. Диктор (чисто): «What if you laughed at the last human on Earth...» → Jake: «Water. Food.
   Power. It's not that hard. I'd do it perfect.» → диктор: «...and woke up as the next one?»
2. **«Три дня»** — ближе всего к идее владельца, говорит диктор рилса из телефона: «What if you were the last human on
   Earth? This guy lasted three days.» → нарезка на телефоне (мороженое, авария, темнота) → Jake: «...I'd do it perfect.»
3. **«Хвастун»** — первая фраза у Jake: «What if I was the last human on Earth? Bro, I'd do it perfect.» → резкая
   склейка: утро, тишина, «...Hello?». Самый быстрый (один на 4-й секунде), но рилс никто не объясняет голосом.
4. **«Спор со зрителем»** — диктор: «What if you were the last human on Earth? Be honest... you'd do better than this
   guy.» (на телефоне подушка безопасности) → Jake: «Easy. I'd do it perfect.»
- Отброшен: начать с аварии Jake и «nearby restaurants» и потом вернуться назад. Смешно, но раскрывает главный
  поворот — «тот же столб».

### Текст v3 (реплики и картинка), 50.9 с
```
 0.1 NARRATOR: What if you laughed at the last human on Earth...
       [ночь, спальня, лицо Jake в синем свете телефона; на экране рилс: парень один в пустом молле
        с горой мороженого → суперкар в фонарный столб, подушка безопасности; Jake фыркает]
 3.9 JAKE: Water. Food. Power. It's not that hard. I'd do it perfect.
       [на телефоне парень из рилса сидит в темноте со свечкой; Jake бросает телефон, гасит лампу]
 8.6 NARRATOR: ...and woke up as the next one?
       [утро, тишина, птицы; за окном пустая улица, брошенная машина с открытой дверью]
11.1 JAKE: ...Hello?                         [Jake посреди пустого перекрёстка]
13.0 JAKE: Water. Cans. Nothing that rots.  [тележка с водой и консервами в пустом супермаркете]
16.2 JAKE: Power dies tonight. So I bring my own.
       [солнечные панели на крыше, генератор; закат: город гаснет квартал за кварталом, горит только его окно]
19.5 JAKE: Day two. Still got lights. Too easy.   [диван, лампа, довольный]
23.4 JAKE: ...Now what?                      [скука: мяч об стену, разговор с манекеном]
24.8 JAKE: Is anyone else alive?             [ноутбук, выдуманный ИИ без логотипа]
26.4 AI: Great question! Here are five ways to make new friends! Number one: join a local club!
33.1 JAKE: Everyone is gone.
34.6 AI: I'm sorry to hear that! Would you like some nearby restaurants?
       [он захлопывает ноутбук; тишина]
39.1 JAKE: Just one.                         [молл, один рожок → гора мороженого (рифма с рилсом)]
       [суперкар, тот же фонарный столб, удар, подушка безопасности]
41.8 AI (phone): It looks like you've been in an accident! Would you like some nearby restaurants?
46.3 JAKE: ...Bro.
       [камера отъезжает: это рилс на телефоне другого мальчика, ночь, кровать — как первый кадр]
47.9 BOY: Bro... I'd do it perfect.          [обрыв; ролик зацикливается на первый кадр]
```

## Отзыв владельца на v3 (2026-12-04)
«Хук не очень цепляющий, очень долгий… начало как будто too complicated». Сюжет можно строить по-своему, хуки — текстом,
без озвучки.

## Версия 4: варианты (2026-12-04, только текст)
**Главная правка:** рилс в начале убираем. Ролик открывается сразу предпосылкой («ты — последний человек»), рилс
появляется только в финале (отъезд камеры — история в телефоне мальчика: «Bro... I'd do it perfect.»). Зритель весь
ролик сам судит героя — и финал ловит его на этом.

**Хуки (≤ 3 с):**
1. «What if you were the last human on Earth... and did everything right?» — непривычно: обычно в таких роликах
   хаос; вопрос «что же тогда пойдёт не так?» держит до конца. (рекомендую)
2. «What if you woke up... and everyone on Earth was gone?» — самый простой, картинка пустого города с 1-го кадра.
3. «What if you were the last human on Earth... and your only friend was your AI?» — сразу самая смешная часть (бодрый
   бесполезный ИИ).
4. «What if everyone disappeared... except you and your phone?» — короче третьего, тот же смысл.
5. «What if you were the last human on Earth? Day one: you do everything right.» — счётчик дней задаёт ритм всему
   ролику.

**Сюжет:**
- **А «Всё правильно» (рекомендую):** диктор говорит «ты», как в остальных роликах канала; голоса — диктор, ИИ,
  мальчик в конце (герой почти молчит). День 1: вода, консервы. День 2: город гаснет, горит только твоё окно.
  День 5: скучно. Спрашиваешь ИИ — «join a local club!», «nearby restaurants?». День 9: молл, гора мороженого,
  суперкар, фонарный столб, подушка. ИИ: «…nearby restaurants?» Отъезд — это рилс у мальчика в кровати: «Bro... I'd do
  it perfect.»
- **Б «Хвастун» (ближе к исходной идее):** первая фраза у Jake в кровати с телефоном: «What if I was the last human
  on Earth? Bro, I'd do it perfect.» → сразу утро, пусто. Дальше как в v3, финал тот же.
- **В «Чат с ИИ»:** весь ролик — переписка/разговор с ИИ, каждый вопрос = новый день; ответы ИИ — шутки; финал тот же.

## Выбор владельца (2026-12-04)
«Второй хук чёткий. Давай без шуток… просто сюжет А. Типа всё как реально случилось бы, если человек остался бы один.
Прям все факты, которые случились бы.»
→ Хук 2, сюжет А, **без шуток**: убраны ИИ-ассистент, Jake, рилс и мальчик в конце. Обычный формат канала: только
диктор (Mike Mills), «ты», факты по порядку времени.

## Текст v5 (2026-12-04), 169 слов ≈ 57 с — ждёт отзыва, не озвучен
```
What if you woke up... and everyone on Earth was gone?          [кровать → окно → пустая улица, машина с открытой дверью]
No cars. No planes. Just birds.                                  [пустой перекрёсток, светофор мигает, голуби]
By noon, your phone loses signal: cell tower batteries only last a few hours.   [телефон «No service», вышка]
That night, with no one to run them, the power plants shut down, and the city goes dark.   [электростанция, город гаснет кварталами]
And for the first time, you see the Milky Way over it.           [Млечный Путь над тёмными небоскрёбами]
By the next day, the taps run dry: water needs electric pumps.   [кран хрипит, капля]
In a week, every fridge in town is rotting, so you live on canned food. It lasts for years.   [супермаркет, тележка консервов]
You hook up solar panels, and yours is the only lit window in the city.   [крыша с панелями → одно окно в тёмном городе]
In a few months, the gas in every car goes bad, so you ride a bike.   [пробка из брошенных машин, ты на велосипеде]
Deer walk down the highway. Grass breaks through the roads.      [олени на шоссе, трава в трещинах]
But the real danger isn't hunger. Scientists say loneliness is as bad for you as smoking fifteen cigarettes a day.   [ты один за столом, ужин на одного]
So every night, you leave your light on... just in case someone out there sees it.   [одно окно горит, камера отъезжает: тёмная Земля]
```
**Финал — варианты:** 1) «So every night, you leave your light on... just in case someone out there sees it.»
(рекомендую: возвращает «единственное окно», кончается картинкой); 2) «And no one will ever say your name again.»;
3) «So you start talking to yourself... because it's the only voice left.»

**Факты и источники:**
- Сотовые вышки на батареях держат обычно 2–8 часов (FCC требовал 8 ч; отрасль: 2–4 ч) — commscope.com, techcrunch.
- Без операторов электростанции отключаются за часы (угольные — 12–18 ч), сеть падает в первые сутки — straightdope
  (Cecil Adams), practical.engineering.
- Водонапорные башни без насосов — запас на часы, до суток — housedigest, engineerfix.
- Бензин в баке портится за 3–6 месяцев — jdpower, AAA.
- Консервы с низкой кислотностью хранятся 2–5 лет (USDA).
- Одиночество = риск как от «до 15 сигарет в день» — доклад главного хирурга США В. Мёрти, 2023 (PBS, NPR).
- Млечный Путь над городом без света: блэкаут после землетрясения в Лос-Анджелесе, 1994 — в обсерваторию Гриффита
  звонили люди про «странное небо» (вне текста, можно в описание).

## Текст v5 одобрен владельцем («ok», 2026-12-04) — финал «leave your light on»
Голос: Mike Mills, 1 дубль (новый аккаунт ElevenLabs владельца, free 10 000 символов; 931 кредит) → `voice/`.
Голос v5 готов: `voice/v5/voice.wav` (52.9 с: паузы ужаты до 0.32 с, atempo 1.03), тайминги `voice/v5/words.json`
(169 слов, распознавание = текст 1:1), превью `voice/v5/WhatIf03_LastHuman_voice_v5.mp3`. Ждёт отзыва на слух.
