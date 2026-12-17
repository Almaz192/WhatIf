# What If 10 «Faked Death» — сценарий и раскадровка (2026-12-17)

Статус: **текст утверждён человеком 2026-12-17, слова не менять.** План сборки ждёт «да»; до «да» нет голоса, агентов и рендера.
231 слово, ~1 200 знаков, ~76–80 с (по темпу ролика 09).

## Текст диктора
1. What if you faked your own death... and one detective didn't believe it?
2. You have two million dollars in life insurance, and it all goes to your best friend. He's in on it.
3. So one night, you take a boat out, leave your phone and wallet on board, and swim back to shore.
4. By morning, the Coast Guard is searching for you.
5. Your friend takes your dog, because you can't bring him with you.
6. But there's no body, so the insurance company can wait up to seven years to pay. And it sends a detective.
7. So now you have to stay dead. You shave your head, grow a beard, and wash dishes in a town where nobody knows you.
8. You don't call your mom, and you don't even google your own name, because someone might be watching who does.
9. A year later, the detective still has nothing, and your hometown holds a memorial for you.
10. You just have to see who shows up.
11. So you stand in the very last row, and your own mom walks right past you.
12. Then your dog lifts his head. He pulls the leash out of your friend's hand, runs past everyone... and sits down right at your feet.
13. The whole town turns around. So does the detective.
14. You fooled the Coast Guard, the whole town, and your own mom... but you couldn't fool your dog.

## Раскадровка (время примерное, точное — после голоса)
| # | ~с | Кадр | Камера | Герой / собака |
|---|---|---|---|---|
| 1 | 0–5 | Траурная рамка с фото героя, свечи, цветы. Из-за неё появляется детектив, наклоняется к фото и щурится. Титул ролика | от фото назад и вбок, быстро, но плавно | фото глупо улыбается; детектив не верит |
| 2 | 5–12 | Ночная кухня: бумаги «$2,000,000», рукопожатие героя и друга; на «He's in on it» пёс между ними | сбоку, опускается к псу | пёс смотрит на одного, на другого |
| 3a | 12–17 | Луна, лодка; телефон светится на сиденье рядом с кошельком | вдоль борта к телефону | напряжён |
| 3b | 17–20 | Герой выползает на берег, на голове водоросли | низко, спереди | выдохся |
| 4 | 20–23 | Утро: витрина с телевизором, в новостях вертолёт и катера над морем, его фото; он смотрит снаружи в капюшоне | с экрана на лицо в стекле | глаза расширяются |
| 5 | 23–27 | Прихожая: друг держит поводок, пёс скулит у двери и нюхает оранжевую кепку героя (**посадка финала**) | крупно на собаку | уши вниз |
| 6a | 27–32 | Пачки денег за стеклом, календарь листает 7 лет | наезд на замок | — |
| 6b | 32–35 | Детектив прикалывает фото героя на доску | с руки на лицо | щурится |
| 7 | 35–44 | Машинка сбривает волосы → борода → гора тарелок, бейдж «BOB» | 3 плана по ~3 с | серьёзный → усталый |
| 8 | 44–51 | Телефон «MOM», он не звонит; поле поиска с его именем, палец над клавишей; захлопывает ноутбук | экран → лицо | страх |
| 9a | 51–54 | Плашка «ONE YEAR LATER»; пустая доска детектива, остывший кофе | медленный отъезд | детектив злится |
| 9b | 54–57 | Афиша на столбе: лицо героя, «MEMORIAL · SATURDAY» | наезд | — |
| 10 | 57–59 | Окно автобуса, примеряет тёмные очки | спереди | решился |
| 11 | 59–63 | Площадь городка, ряды стульев, сцена с фото из кадра 1. Он стоит сзади; мама проходит в шаге | сбоку, вместе с мамой | не дышит → выдох |
| 12a | 63–66 | Музыка обрывается. Нос шевелится, уши вверх | макро на собаку | узнал |
| 12b | 66–69 | Поводок вылетает из руки друга; бег по проходу между рядами | низко, сбоку вдоль бега | радость |
| 12c | 69–72 | Пёс садится у ног, хвост стучит по земле | с собаки вверх на лицо | герой замер |
| 13 | 72–75 | Все ряды оборачиваются волной; последний — детектив, медленно улыбается | вдоль рядов → детектив | — |
| 14 | 75–80 | Полицейская машина изнутри: герой в наручниках, пёс рядом лижет ему щёку | спереди, медленный наезд | «ну всё» → не сдержал улыбку |

Опознавание героя: те же большие глаза, нос клином, веснушки и **оранжевое** (сначала свитшот и кепка, потом футболка под курткой).
Собака: кареглазый рыжий пёс с тёмными ушами и **оранжевым ошейником** — виден в кадрах 2, 5, 11, 12, 13, 14.
Шапка: титул на фразе 1 → «ONE YEAR LATER» в 9a. Других плашек нет.

## Переиспользуем
Герой `cast/You.tsx` (борода `beardStyle: "full"`, очки, стрижка `buzz`); детектив `videos/tenmil/shotsB_diner.tsx` (`DETECTIVE`), мама
`cast/people.tsx`; собака — позируемая `videos/ant2/shots1_dog.tsx` (`PoseDog`), переодеть и доделать; кухня `world/ten/momHome.tsx`;
ванная `world/ten/passport.tsx`; стол улик `world/ten/evidence.tsx`; комната и ноутбук `world/usb/roomA.tsx`, `laptopA.tsx`; телефон «MOM»
`world/ten/phone.tsx`; хранилище `world/usb/vaultD.tsx`; автобус `world/luck/busB.tsx`; городок `world/ten/town.tsx`, `backdrop.tsx`; стулья
и двор `world/sleep/wedding.tsx`; полиция `world/ten/street.tsx`; ночной берег, море и лодка — `GlitchHistory/app/src/world/{beach,ocean}.tsx` (копия, переодеть).

## Строим заново
Собака: сидит, принюхивается, бежит галопом, лижет, стучит хвостом. Мемориал на площади с рядами людей. Вертолёт и катера (на экране телевизора).
Мойка посуды. Доска детектива. Салон полицейской машины.

## Тон и запреты
Только несчастный случай на лодке: никаких намёков на самоубийство, тела, крови. Без реальных логотипов и эмблем. Оба глаза у героя всегда одинаковые.
