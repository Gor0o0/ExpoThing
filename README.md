# Остров ветров · Wind Island

**0.0.174 · Chapter.Update.Patch**

Небольшой экспериментальный мобильный 3D-платформер на Expo Go. Открытый остров, два героя, воздушная магия и духи ветра. Этот прототип не является копией Super Bear Adventure или Wuthering Waves.

## Скачать

[**Скачать полный архив ExpoThing 0.0.174 (ZIP)**](https://github.com/Gor0o0/ExpoThing/archive/refs/heads/v0.0.174.zip)

**Windows:** распакуйте ZIP, запустите `start-android-qr.cmd` двойным кликом и отсканируйте QR-код в Expo Go (SDK 58). Ноутбук и телефон должны быть в одной локальной сети. Если есть ранее установленная сборка, можно распаковать поверх неё с заменой файлов, сохранив node_modules.

## Запуск на других системах

```sh
npm ci
npx expo start
```

Открыть QR-код в совместимой версии Expo Go. В браузере: `npm run web`.

## Управление

| Действие | Телефон | ПК (web) |
| --- | --- | --- |
| Движение | Джойстик (до края — бег) | WASD / стрелки, Shift |
| Кувырок / скольжение на бегу | Кнопка «Кувырок» / «Скольж.» | Z |
| Камера | Перетаскивание по миру | Перетаскивание мышью |
| Прыжок / планер | Нажать / удерживать прыжок в воздухе | Space (удерживать) |
| Бег по стене / прыжок от стены | Прыгни на отмеченную стену, веди джойстик вдоль неё; ещё раз нажми прыжок для отталкивания | Space + W к стене, затем A/D вдоль неё; Space ещё раз |
| Воздушный рывок | Кнопка ветра | Q |
| Удары / комбо | Меч, до 4 последовательных ударов | F |
| Силовой выпад | Удержание кнопки меча | Удерживать F или V |
| Воздушный удар | Прыгнуть, затем нажать меч | Space, затем F |
| Печать | Отдельная кнопка | C |
| Идеальное уклонение / Ответ | Рывок перед ударом врага, затем меч | Q, затем F |
| Раскол неба | Буря (после 3 попаданий) | R |
| Смена героя | Портрет (если в команде двое) | E |
| Состав команды | Настройки → Команда, только вне боя | Esc → Команда |
| Разговор с хранителем ветра Алей / активация святилища | Карточка взаимодействия рядом | T |

Пять каменных платформ и восходящий поток позволяют собрать три дополнительных воздушных кристалла. На восточном берегу расположен отдельный маршрут к смотровой площадке: три диска с компасными мозаиками и скрытый четвёртый воздушный кристалл. Подход отмечен каменными стрелками. У северо-западной мельницы новый восходящий поток поднимает героя к маршруту на планере, заканчивающемуся отдельной высокой площадкой с кристаллом. Рывок в воздухе восстанавливается после приземления или внутри потока. Четвёртая атака, силовой выпад и Печать призывают разные тени меча; удар с воздуха возвращает их и усиливается. Уклонение непосредственно перед ударом врага на короткое время открывает контратаку. Раскол неба заряжается попаданиями, запускает кинематографическую сцену и направленный разрез без трансформации героя. При потере всех сердец герой возвращается на точку старта, собранные кристаллы сохраняются.


**Первое побочное задание.** Аля отмечена золотой точкой на миникарте рядом со стартом. Подойди и прими её просьбу, собери первый наземный кристалл на тропе, затем вернись за 25 монетами. Кристалл остаётся у тебя, уже собранный тоже засчитывается. Прогресс задания и награда сохраняются при перезапуске приложения (если локальное хранилище доступно) и после гибели. Кнопка «Начать заново» явно сбрасывает прогресс. Все собранные кристаллы, включая необязательные секреты, сохраняются при закрытии приложения. Дополнительно на острове разбросаны 12 золотых монет (+1 за каждую), а после первого поражения каждого духа на земле остаётся крупная монета (+3 при подборе). Монетки подбираются при приближении; невзятые награды духов и уже собранные монеты сохраняются. Повторный бой после перезапуска не создаёт вторую награду того же духа. Расходования монет и прокачки пока нет.

На южном берегу руина с отмеченной горизонтальной дорожкой ветра. Поднимись на естественный земляной выступ, прыгни к стене и веди джойстик вдоль неё. Бег расходует общую выносливость (23/с) и не поднимает героя. После контакта нажми прыжок ещё раз, чтобы оттолкнуться вверх; такой прыжок доступен один раз до приземления. Направь героя к вершине, затем пройди вправо по гребню к прежнему кристаллу.

**Основная цель острова.** Собери три отмеченных синим наземных кристалла (на тропе, у центра и на восточном берегу), затем подойди к святилищу на севере (ромб на миникарте) и активируй его. До сбора всех трёх оно не активируется. Побочное задание Али не обязательно, и его первый кристалл одновременно засчитывается в основную цель. Все кристаллы и статус прохождения сохраняются, найденные секреты не появляются повторно. Противники возвращаются при новом запуске, исследование остаётся доступным.

**Ветряная станция.** На западной стороне центральной возвышенности (метка с пропеллером) можно запустить дополнительный восходящий поток. Подойди к механизму, нажми «Запустить ветер» (T) или направь силовой удар (удержание меча / V) в переднюю сторону пропеллера, затем зайди в поток справа и поднимись выше площадки, после чего перелети на неё на планере. Станция не требует ресурса или задания, сохраняет состояние после перезапуска, существующие потоки остаются прежними.

**Паркур:** кнопка Z / нижняя контекстная кнопка выполняет короткий кувырок на земле в выбранном направлении (без движения — вперёд по взгляду), а при беге переключается на скольжение. Кувырок не даёт неуязвимости и не расходует выносливость; прыжок, рывок, атака или попадание прерывают его.

**Ветер для Миро.** У беседки в западной части острова механик Миро просит запустить ветряную станцию. Прими просьбу, пройди по отмеченной тропе к станции, запусти её и вернись за 15 монетами. Если станция уже запущена, просьба сразу готова к сдаче, но награду нужно получить отдельным взаимодействием. Прогресс и награда сохраняются вместе с заданием Али и основной целью.

**Журнал заданий.** Открой через меню паузы или J. В журнале отображается основная цель и состояние обеих побочных просьб. «Авто» оставляет прежнее отображение активных заданий; можно выбрать только Алю, только Миро или скрыть побочные подсказки на экране. Кнопка «?» показывает подсказку исключительно по запросу; закрытие журнала её скрывает. Настройка отслеживания сохраняется отдельно от прогресса.

**Карта острова.** Нажми миникарту или M. Большая карта показывает текущее положение, основные цели, NPC, видимые кристаллы и живых духов; слои можно выключать отдельно. Спрятанные кристаллы появляются на большой карте только после находки. Условные обозначения раскрываются по запросу; закрытие карты возвращает игру в предыдущее состояние паузы.

**Площадь у развилки.** От точки старта можно дойти до открытой площадки с компасной мозаикой, каменными и деревянными воротами. Это основание будущего уютного хаба: оба прохода физически открыты, но пока не переводят между отдельными уровнями.

**Графика и бой.** Морская рябь получила более мягкие блики и световые узоры на мелководье. У контратаки новое движение меча через цель, приподнятый замах и асимметричное завершение; окно попадания, урон и управление не изменились.

## Проверки

```sh
npx tsc --noEmit
npm run lint
npx tsc --ignoreConfig --target es2022 --module commonjs --outDir /tmp/expo-logic src/game/play.ts src/game/island.ts src/game/mesh.ts src/game/animation.ts src/game/effects.ts src/game/wind.ts src/game/cinema.ts
node tests/wind-game.cjs /tmp/expo-logic
```

Это экспериментальная версия; Android/iOS в Expo Go требуют проверки на реальном устройстве.

## v32 · Пространственный разлом

Финальный разрез использует сохранённое направление удара. Камера выбирает свободную сторону с учётом деревьев, домов и воздушных платформ. Дальний знак, жёсткий свет в серой паузе, короткая инверсия, раскрытие краёв земли и лучи работают в одной системе координат. Осколки имеют замкнутые грани, собственное вращение и глубину. Разлом меняет вид поверхности на время выброса. Коллизии острова, дальность урона 22 единицы и момент попадания через 4,25 с сохранены. Декоративный след уходит чуть дальше границы попадания. Клинок закреплён в правой кисти, форма персонажа не меняется.

### Полировка боя — версия 2

У комбо сохранены прежние три удара, урон и тайминги. Реальные боковые выпады проходят проверку столкновений. Камера почти удерживает кадр в момент удара и плавно догоняет героя. Новые VFX используют полупрозрачную маску, отдельные режимы свечения и призраков движения, затухающие ударные волны и осколки. Прототип проверен на WebGL в браузере; производительность Expo Go на телефоне отдельно не измерялась.

### Версия 3 — полировка анимации

Раздельные плечи, локти, кисти, бёдра, голени и ступни; двухзвенная кинематика ног; разные позы ходьбы, бега, прыжка, парения, рывка, приземления и восстановления после ударов. Дополнительно — дыхание, моргание, движения ушей, трёхсекционный шарф с задержкой между звеньями, позы заряда ультимейта, реакция духов на удар и исчезновение. Хореография, параметры боя и уровень из версии 2 сохранены.

Для тестирования анимаций добавьте `src/game/animation.ts` к списку файлов в команде компиляции тестов.

### Версия 4 — кинематографическая хореография

Каждый из трёх ударов теперь имеет замах, выразительный размах, плавный воздушный follow-through и самостоятельное приземление. Визуальная фаза восстановления продолжает играть после окончания окна нанесения урона; следующий удар смешивается с текущей позой, не сбрасывая высоту. Рывок, прыжок или движение после удара отменяют возврат плавно, не блокируя управление. Меч растворяется, камера мягко догоняет героя, в момент приземления появляется ненавязчивый след ветра. Свойства и длительности боевых окон не изменены.

### Версия 5 — ясный ритм боя

Три последовательных удара имеют длительность 0,60 / 0,66 / 0,92 секунды. В начале каждого есть читаемая подготовка, затем один контролируемый боковой выпад и синхронизированное попадание. Урон и диапазон прежние, однако он теперь начисляется в момент удара, а не при нажатии кнопки. Один следующий удар можно заранее поставить в очередь; уклонение отменяет подготовку и очередь. Ослаблены копии силуэта и остаточные эффекты, поэтому тело и меч остаются различимыми. Плавное приземление и возврат в обычную стойку сохранены.

### Версия 6 — экранный VFX-пайплайн

Рендерер рисует сцену в цветовую текстуру и глубину, затем выполняет два прохода извлечения/гауссова размытия свечения в половинном разрешении и финальный композит. Альфа в текстуре сцены используется как маска эмиссии магии: яркое небо и обычные материалы не попадают в bloom. Эффекты настраиваются через `ScreenFx` в `src/game/post.ts`:

- `waveCenter` и `wave` — экранная позиция источника, радиус и сила расширяющейся рефракции; смещаются реальные UV координаты текстуры мира.
- `focus`, `radialBlur`, `chroma` — локальное радиальное размытие в движении (12 взвешенных выборок) и цветовая дисперсия в момент ударной волны.
- `bloom`, `flash`, `vignette` — интенсивность мягкого ореола, импульс света и затемнение краёв.
- `magicLight` в сценовом шейдере подсвечивает геометрию мира с затуханием по расстоянию от точки попадания.

Моменты ударов, вихрь, рывок и «Раскол неба» используют общий пайплайн. UI не размывается. Промежуточные текстуры ограничены примерно 2,1 млн пикселей, bloom хранится в половинном разрешении; при ошибке создания шейдеров или framebuffer предусмотрен прямой рендер без постобработки. Проверка проведена на WebGL, мобильная производительность требует отдельного теста на устройстве.

### Версия 7 — независимые эффекты мира

Удар, попадание, рывок и ультимейт создают события `WindEvent` с координатами, временем и направлением в мире. Воздушный разрез продвигается самостоятельно, расширяется, изгибается и рассеивается даже после ухода персонажа. Эффекты частиц рассчитываются по аналитическим траекториям с индивидуальными сроками жизни. Изогнутое объёмное сечение лезвия и трёхмерные осколки рисуются одной динамической пачкой геометрии, а не картинкой поверх камеры. Отдельно записывается история контура меча и пути рывка в мировых координатах, поэтому след остаётся там, где действительно прошёл герой. Пространственная рефракция и локальный свет также привязаны к событиям ударов, а не к текущим координатам персонажа.

Новые тесты проверяют независимость координат события от последующего рывка, неизменность траектории, затухание и отсутствие сохранения ссылок на изменяемые координаты. Боевые свойства и кинематика персонажа версии 5 сохранены.

### Версия 8 — выразительная магия ветра вместо кинжалов

Оружие из рук героя убрано: он управляет ветром жестами. Первый удар выпускает широкое воздушное лезвие направленно вперёд, второй образует две пересекающиеся дуги в разных наклонных плоскостях, третий поднимает героя и заканчивается нисходящим ударом воздушного столба с расходящимися волнами. Заметные осколки и радиальные лучи подтверждают момент контакта. Все основные эффекты по-прежнему живут в координатах мира. Ритм, буфер комбо и урон из версии 5 сохранены.

Вдохновение: механика теней мечей и воздушной атаки Картезии из [официального гайда Kuro Games](https://wuwaguide.kurogames.com/en/?role_id=1409&strategy_id=14084); дизайн эффектов, формы и анимации реализованы самостоятельно.

## Experimento v9 — разрез ветра (отдельный прототип)
Четыре этапа комбо: боковой разрез, встречные разрезы, воздушный нисходящий удар и финальный удар с призванной тенью меча. Ульта R после 3 попаданий — прямой разрез на дистанцию до 22 единиц, с отдельной постановкой, короткой сменой цветовой обработки, пролётом клинка и следом в мире. Герой не трансформируется. Вдохновение: [официальный гайд](https://wuwaguide.kurogames.com/ja/?role_id=1409&strategy_id=12058), не точное воспроизведение оригинальной анимации. Оригинальные модели и эффекты не использованы.

## Experimento v10 — читаемые разрезы
Новый графический профиль разрезов: широкая плотная грань, отдельный яркий край, пространственное движение и окраска, не зависящие от наличия врагов. Контактные вспышки ограничены четырьмя крошечными частицами, без ударной волны или подсветки на цели. Точное сравнение с оригинальной записью пока требует самого видеореференса.

## Experimento v11 — разбор видеореференса
По предоставленной 57-секундной записи выделены фазы: тонкий одиночный разрез, перекрёстные дуги, двойные ромбы с соединяющим импульсом и призма из светящихся линий. Ульта отделена от обычной камеры: рука, поднятый клинок, крупный план, широкий штормовой кадр, графический монохромный акцент и возврат в реальный мир на направленном разрезе. Без изменения модели персонажа. Все модели и шейдеры создаются непосредственно игрой; исходный ролик не входит в исходники.

## Experimento v12 — хореография, призмы и воздушный удар
Переработана артикуляция корпуса, плеч и ног отдельно для каждого удара; ромбы теперь объёмные и соединены волнообразными нитями света, призма получила фасеточные грани и дополнительные вертикальные штрихи. Добавлен удар с воздуха (прыжок + атака), вызывающий колонну и расходящиеся кристаллические осколки при приземлении. Катсцена стала подвижнее, дополнена ветвящимися молниями и сохраняющимся тонким следом разреза; герой не меняет облик. Сохраняются минималистичные попадания, а урон и эффекты независимы.

## Experimento v13 — масштаб финального разреза
В широком кадре штормовой сцены клинок получил большие красно-фиолетовые грани, отдельные лазурные дуги и точную перспективную композицию. Чёрно-белый акцент разделяет фазы, а игровая сцена кратко замирает перед выбросом. Линия разреза теперь следует высоте рельефа на протяжении всей траектории и видна после основного импульса. HUD скрыт до начала выброса. Урон и трансформация не изменены.

## Experimento v14 — полноценный меч
Новый оригинальный низкополигональный клинок рассчитан на мультяшного героя: гранёное голубое лезвие, рукоять с обмоткой, серебристая гарда и светящийся сердечник. Меч закреплён в правой кисти одной точкой хвата в обычном состоянии, комбо, воздушной атаке и катсцене. Углы кисти меняются по фазе удара; след вычисляется от гарды до реального кончика меча, а магические удары остаются самостоятельными мировыми эффектами.

## Experimento v15 — Печать ветра и тень меча
Добавлено отдельное умение C / экранная кнопка «Печать». Оно фиксирует цель в радиусе 8,7 единиц, создаёт вращающиеся ромбические знаки, удар с вертикальным потоком и независимую спектральную тень меча на 9 секунд. Воздушный удар в радиусе тени возвращает её и выпускает дополнительную волну, без трансформации героя. Действуют собственный откат, проверка попаданий и минимальные эффекты контакта. Хореография основывается на отрезках 7–14 и 19–24 секунд предоставленного референса.

## Experimento v16 — три тени и силовой выпад
Удержание обычного удара или V запускает отдельный силовой выпад после текущей атаки. Четвёртый обычный удар призывает зелёную тень, силовой выпад — синюю, «Печать» — фиолетовую. Они существуют одновременно в мире и распознаются не только по цветам, но и по форме основания. При воздушном ударе тени возвращаются к фактической позиции героя; сила выброса зависит от числа отозванных теней. Проверены короткое нажатие, удержание, откат, размещение и отзыв.


## Experimento v17–25 — дальнейшая полировка
- Воздушный удар: краткое зависание, ускорение падения, шлейф фактической траектории и направленный возврат трёх теней.
- Контрастные грани обычных атак, раскрытие ромбов с осколками, самостоятельная геометрия Печати.
- Объёмная штормовая сцена и контрастный монохром; в финале реальное направленное преломление изображения вдоль разреза.
- Индивидуальные позы руки с мечом для каждого удара, непрерывные переходы и краткая реакция камеры с возвратом в исходное состояние.
- Идеальное уклонение и контратака с отдельным окном активации, уроном и эффектом; обычный рывок без угрозы не открывает ответ.
- Прозрачность мешающих крон, наземные печати и ударные волны учитывают высоту рельефа; воздушные платформы сохраняют собственный уровень.

Проверки TypeScript, ESLint, логики игры и WebGL выполняются на каждой итерации. Это частный экспериментальный прототип; производительность и запуск на физических Android/iOS-устройствах пока не измерены. Оригинальные модели, эффекты и видеоматериалы сторонней игры в архив не включены.

## Experimento v26 — состояние трёх теней и стресс-проверки
Три компактных знака над боевым HUD показывают цвет/тип тени, оставшееся время и возможность отзыва с текущей позиции (пунктир — за пределами радиуса). Истечение срока и отзыв сразу очищают соответствующий знак. Ограниченная очередь визуальных событий в первую очередь удаляет истёкшие эффекты и короткие сигналы попаданий, не уничтожая активные тени или происхождение текущего кинематографического разреза. Добавлены проверки переполнения очереди и 14 400 обновлений с переменным шагом времени и смешанным вводом.

## Experimento v27 — качество графики
В меню паузы появились два режима. «Высокое» сохраняет прежний масштаб и все эффекты. «Сбалансированное» уменьшает ширину и высоту промежуточного буфера сцены и bloom до 75% (около 44% меньше пикселей в этих буферах); HUD остаётся в исходном разрешении. Сложное вычисление направленного преломления выполняется только пока разрез имеет ненулевую силу. Игровая логика и эффекты не отключаются ни в одном режиме. Это снижение нагрузки на промежуточный рендер, а не утверждение о конкретном приросте FPS на устройстве.

## Experimento v28 — изящные разрезы и след клинка
Сопоставлены первые 0,4–1,6 с видеореференса. Вместо широких полупрозрачных отпечатков всего клинка остаётся короткий, плавно интерполированный след его внешней части, который зависит от скорости движения и не появляется при почти неподвижном мече. След не соединяет разные взмахи, а уже созданные вершины остаются в пространстве. Первый самостоятельный воздушный разрез стал длиннее и тоньше, второй состоит из двух последовательно проявляемых перекрёстных разрезов вместо трёх сходных дуг. Срок жизни, урон, очередность и остальные боевые навыки не изменены. Добавлены тесты границ следа, порога скорости, раздельности цепочек и исчезновения.

## Experimento v29 — сияние разрезов и пространство для больших ударов
По кадрам 0,6–3,2 с исходного ролика: добавлено тонкое белое ядро и насыщенный голубой ореол воздушной дуги, вместо тёмной двойной кромки. Камера слегка отдаляется на первом и втором ударе и плавно шире раскрывает пространство на третьем и четвёртом (двойные ромбы и призма); подбирается высота и мягко возвращается прежний план. Полное четырёхударное комбо проверено в WebGL, ошибок графики нет. Логика удара и уровни качества прежние.

## Experimento v30 — раскрытие ромбов и призмы
Два пространственных ромба сначала раскрывают контуры, затем поворачиваются и повторно вспыхивают синхронно; тонкие световые связи и четырёхлучевая звезда соединяют их в реальном пространстве. Призма вырастает от основания, её световой импульс поднимается по граням, а у земли отдельным кольцом расходится волна. Сравнение с v29 и кадрами 1,8–3,4 с референса проведено в WebGL. Урон и призыв тени не изменены; тест отдельной кинематики проверяет два пика, поворот, раскрытие и затухание.

## Experimento v31 — золотая печать в начале «Раскола неба»
По крупному плану 47,8 секунды видеореференса добавлен отдельный жест левой руки: перед ладонью в мировых координатах раскрываются три поворачивающиеся золотые рамки с голубым центром. Золотой символ существует лишь при подготовке и полностью затухает до главного удара, а меч всё время остаётся в правой руке. Начальный кадр чуть шире, чтобы знак и персонаж были видны вместе. Проверены фазы печати и полная катсцена без смены героя, ошибок WebGL и потери направленной рефракции.

## Experimento v32–34 — Astra 6.3
Пространственный разлом: бегущий фронт с независимыми объёмными осколками, согласованный с рельефом и положением камеры. Новые планы катсцены и привязка кинематографического клинка к оружию Лиссы, контрастная графическая пауза и световые столбы. Изменены траектории, позы и самостоятельные разрезы обычного комбо; прерывание до удара отменяет его. Проверены обычная карта с реальными противниками, набор энергии и ульта. После двух ударов над пустой землёй реальный боковой диапазон составил 2,91 единицы; затем Лисса вернулась в нейтральное состояние, без третьего удара, с восстановленным управлением.

## Experimento v35 — воздушный удар
Завершён начатый Astra новый воздушный удар: зафиксированная при активации траектория вперёд, разворот и поджатие корпуса при падении, наземная волна с переменной высотой и раскрывающимися складками, независимый эффект отзыва клинков. Без ввода направления на воздушной платформе сохраняется вертикальная посадка. Добавлены тесты направленного перемещения при четырёх шагах симуляции, сохранения исходного направления при смене ввода, одного приземления и конечных поз. Проверена реальная WebGL-запись двух последовательных прыжков и ударов без врагов. FPS физического Android не замерен.

## Experimento v36 — нисходящая Печать
Перед ударом «Печать» возникает настоящий гранёный спектральный меч, ускоряется к захваченной точке и касается земли в фазу фактического попадания. После удара остается самостоятельная тень. В кадре камера плавно раскрывает высоту и смещается вбок, чтобы и Лисса, и меч оставались читаемыми. Световой столб и звезда раскрываются на точке удара. Проверены 64 кадра WebGL, применение Печати и отзыв тени воздушным ударом без врагов. Урон и откат не менялись.

## Experimento v37 — силовой выпад
Перед выпуском силового удара три наклонные рамки стягиваются вокруг центра энергии. Два самостоятельных пущенных навстречу друг другу воздушных разреза имеют объёмную наклонную плоскость, бело-голубой край, движущуюся головку и исчезающий хвост. Зафиксированная позиция источника и траектория не следуют за персонажем. Урон и откат не менялись. Проверены TypeScript, ESLint, игровой набор, конечность геометрии, монотонный рост фронта и затухание, фактическое создание и отзыв синей тени; 58 кадров WebGL без ошибок.

## Experimento v38 — отзыв всех трёх спектральных мечей
При отзыве каждый из трёх спектральных клинков не просто оставляет световую линию: виден движущийся гранёный меч с рукоятью, ориентированный по касательной к собственной изогнутой траектории. Цвет, поворот и временной сдвиг зависят от типа тени. Перед финальной волной клинки постепенно сжимаются и исчезают. Проверены независимые конечные позы, непрерывность и затухание, весь цикл из Печати, силового выпада, четырёх ударов и воздушного отзыва (128 кадров WebGL, три тени и три отзыва подтверждены; ошибок GL нет). Игровая логика и баланс не изменены.

## Experimento v39 — идеальное уклонение и контратака
Короткая голубая вспышка раскрывается в тонкие золотые ободы на исходном месте уклонения. Две взаимно перпендикулярные плоскости сохраняют читаемость при боковом рывке, а для идеального уклонения размытие камеры уменьшено. Ответный удар теперь выпускает самостоятельную широкую горизонтальную волну вместо второго варианта обычного скрещённого выпада. Проверены TypeScript, ESLint, игровой набор, 60 кадров WebGL с реальной атакой AI в контролируемой сцене: рывок по моменту замаха, без урона игроку до контратаки, здоровье цели снизилось с 3 до 1, заряд вырос до 1. После окончания ответа игрок не защищён от следующего обычного удара — это тоже подтверждено; баланс не менялся.

## Experimento v40 — добровольная диагностика производительности
В паузе появился выключенный по умолчанию переключатель «Счётчик FPS (цикл)». Включённый счётчик локально измеряет интервалы кадров JS-цикла по реальным timestamp, раз в секунду показывает приблизительную частоту и 95-й процентиль интервала. Не измеряет GPU-время и фактически показанные экраном кадры. Пауза/фон/смена качества сбрасывают окно; никаких сетевых запросов и сбора данных. Проверены синтетические интервалы 60/20/1 Гц и настоящий неинструментированный WebGL в обоих режимах, переключение в меню и ландшафтные окна 844×390 и 640×320. Результаты SwiftShader не являются FPS физического телефона.

## Experimento v41 — оптимизация bloom
В режиме balanced изображение сцены всё ещё рендерится в 75% ширины/высоты, но обе низкочастотные текстуры свечения стали 1/3 размера этой сцены вместо 1/2. Радиус размытия в UV сохранён. При 844×390 каждый bloom-буфер использует 211×98 вместо 317×147 пикселей (55,6% меньше); сцена остаётся 633×293. У high прежние размеры 844×390 и 422×195. Проверены 26 одинаковых кадров Печати до/после в balanced, средняя абсолютная разница каналов 0,29 из 255 на JPEG-кадрах, обе версии визуально близки; 26 кадров high также отрисованы без ошибок GL. Это сокращение объёма промежуточного рендера, не заявка на прирост FPS телефона.

## Experimento v42 — нисходящая плоскость финальной призмы
Четвёртый удар сохраняет реальную игровую форму и тайминг. С верхнего края опускается более выраженная полупрозрачная квадратная плоскость с градиентной световой полосой; она затухает при контакте, не загораживая Лиссу на обратном подъёме. Центральная заливка вспышки ослаблена, линии остаются яркими. Проверены одинаковые 82 кадра фактической цепочки на обычной карте с 6 врагами до/после: координаты, состояние, здоровье, попадания и заряд совпали; 4 удара, 1 победа, заряд 3, GL=0. TypeScript, ESLint, игровой набор прошли.

## Experimento v43 — плавный возврат к движению
После последнего опорного шага комбо персонаж сразу реагирует на направление, но его скорость нарастает от 28% до обычной за последние 60 мс атаки и следующие 140 мс. Это устраняет мгновенный скачок от боевой позы к ходьбе; рывок и обычное движение вне комбо не менялись. Наклон корпуса и положение ног плавно смешиваются с походкой. В тесте на обычной карте проведены два реальных попадания, затем удержано направление: третий удар не возник, движение возобновилось, заряд остался 2. Проверены TypeScript, ESLint, игровой набор и 54 кадра WebGL, в том числе четыре шага симуляции в тестах.

## Experimento v44 — живые духи на миникарте
Миникарта показывает фиолетовые метки живых духов, не смешивая их с голубыми кристаллами. Положение обновляется при перемещении противника, побеждённый удаляется. Положение округляется до половины единицы, чтобы не обновлять SVG при микроскопических движениях. Никаких изменений боевых механик. Проверено 82 кадра фактического маршрута: в DOM миникарты шесть маркеров до боя, пять после победы, заряд 3, GL=0; TypeScript, ESLint, игровой набор прошли.

### v45 — touch controls and camera
- Pause and character switching use actual HUD buttons, with enlarged touch targets and press feedback, above the gameplay gesture surface. Attack/dash/jump and multi-finger movement remain on the existing input surface.
- Camera drag reverses both axes relative to v44 by default. Pause → Инверсия камеры restores the previous direction when disabled. Preference is saved locally, independent of a new game.
- Android feedback: user reported smooth high-quality gameplay on POCO F6, with a short FPS drop during the ultimate. No quality reductions in this version.

### v46 — contrast between light and grand strikes
Light strikes keep the daytime island's original colors, with blade-local illumination rather than a heavy scene-wide darkening. The two large geometric strikes and ultimate retain their dramatic lighting.

### v47 — readable hit feedback
The spirit's white material flash is capped at 24% of its old strength and fades quickly. Creature shape, recoil, health, charge, geometry and blade emissions are unchanged.

### v48 — connected diamond gates
A short world-space luminous bridge links the two apertures during their coordinated release, with a bright spine and soft outer bevel. It dissipates between pulses; no permanent line or added damage.

### v49 — storm pressure sheets
During the ultimate pull-back, three asymmetrical torn pressure sheets converge on the animated sword tip. The traveling front brightens the sheets, which turn into broad violet shadows when the blade's scarlet facets emerge. Hero, timing, charge and damage remain unchanged.

### v50 — engraved world during the monochrome cut
After the black-and-white graphic slash, the actual rendered scene is briefly outlined from its own luminance edges. Ink and pale contour marks fade in and out, preserving the luminous cut; the graphic impact and return to normal color are not replaced. This grading is confined to the monochrome cinematic phase.

### v51 — dominant aperture at the rupture
The existing four apertures have a visual hierarchy. The main one opens into a large angled diamond with luminous beveled edges, using the cinematic side selected at the beginning of the cast; the other gates remain smaller. It is fixed in the world and follows the release timing, rather than tracking the screen or the character.

### v52 — softer silver monochrome
Replaced the hard black and white outline treatment with a restrained silver grade. Only substantial luminance boundaries catch a slight light; flowers, clothing and the luminous incision are no longer outlined aggressively. The black-white graphic strike and return to color are unchanged.

### v53 — continuous return to the follow camera
Recovery starts earlier as the rift dissipates and HUD elements fade in as the camera settles. Airborne casts now interpolate toward the same ordinary jump camera used after release, instead of abruptly applying airborne framing at the end. Roll, eye, target and lens interpolate to their gameplay values. No changes to damage, charge or the active ultimate phases.

### v54 — first original audio experiment
Original 6.05-second stereo ultimate sound, generated by `scripts/generate-ultimate-sound.py` (optional NumPy/SciPy authoring tool; no runtime Python). Layered wind, seal chimes, gathering pressure, a brief hush, then a low impact at 4.25 s. The shipped MP3 is approximately 122 KB. Expo Audio starts it from simulation time, pauses and resumes with the game, compensates for large drift, and stops on mute/reset/end. Effects volume: 100%, 50%, off, persisted. No music or other attack audio yet. SDK 58's Expo Audio dependency is the only new package.

### v55 — wind vortices and steel
The same original 6.05-second ultimate sound has three stereo inward-moving wind vortices, Doppler-like pitch bends and short inharmonic metallic strikes at the sigil, raised sword and graphic cut. The audio after 2.9 seconds is sample-for-sample unchanged in the original WAV. No additional runtime dependency or change to camera, animation, or game events.

### v56 — continuous graphic cut
The opening pressure sweep moves from its first impact frame, the final needle peels away from the same sword-origin composition before recentering, and the expanding white reveal overlaps the needle rather than leaving an almost-empty dark frame. Sharp individual poses, camera choreography, gameplay timings, and audio are intact. The shader change affects only the 2.53–3.42s graphic cut.

### v57 — descending wind blade
A tapered, crossed pressure blade follows the captured plunge target through descent; at landing it opens into two angular blue fins and a stronger vertical shaft, then recedes into the previous ground wave. The warm horizontal flash is restrained. Target, trajectory, landing, poses, damage and recall logic are unchanged.

### v58 — spinning airflow
The three existing wind vortices are amplitude-modulated by a smooth three-lobe blade-pass gate accelerating from 11 to 44 pulses/s, with a small stereo phase difference and band-filtered pulsed air. No motor samples, no new dependency. Source WAV from 2.5 seconds onward is sample-identical to v57; steel, the quiet interval and final impact remain unchanged.

### v59 — normal attack audio I
Two small original stereo wind/steel clips play on the first and second actual slash release events (not on button presses or enemy hit events). The second has a second short cross-sweep. Existing effects volume controls both clips. Players and event IDs are independent, with pause/mute/reset and stale-seek handling; no additional dependencies or combat/animation changes.

### v60 — geometric attack audio
Third and fourth sounds follow the real formation `preparedAt`, not a guessed delay: left/right/closing diamond pulses, the descending prism and its ground contact followed by the rising energy. The preparation and release share the same event ID, avoiding restarts; a canceled wind-up stops its sound. All four normal swings now have independent original assets and share the effects-volume setting. No new dependencies or combat geometry changes.

### v61 — heavier contact and dark pressure
All five original sound assets retain their duration and event timing. New procedural rough-contact impulses excite short, inharmonic thick-body resonances inspired by ceramic rolling over concrete. The four normal strikes emphasize lower mids and textured friction instead of light steel chimes. The ultimate preserves accelerating rotor-like airflow and the graphic cut's quiet interval, replacing the high click, clean held tone and bright fragments with damped contact and dark pressure. No new runtime dependency, gameplay, animation, or camera change.

### v62 — hard normal-attack material
The approved ultimate MP3 and its generator are unchanged. Normal strikes now use short, irregular clusters of hard surface contacts, damped inharmonic body modes, and reduced cloth-like sustained airflow. No attack event, timing, duration, input, or graphics change. The new authoring-only hard_contact.py is independent of the ultimate synthesizer.

### v63 — reference-informed pressure arcs
The original private gameplay recording was examined as a mixed audio signal, never used as a game asset. The first broadband attack peaks precede the lower pressure peaks by roughly 50 ms; the large geometric effects have stronger low-frequency energy and fewer high-frequency transients than the light cuts. The original, independently synthesized normal sounds now recreate this temporal contrast: a short broadband cutting edge followed by damped low pressure. No sample or music from the reference, no change to the approved ultimate, timings, controls or visuals.

### v64 — sliding edge
Added a short direction-dependent granular slip trace after each normal-cut onset, separately for both cross swipes and each geometry beat. Its asperity ripple accelerates and the broad spectral emphasis shifts as it moves. The approved v63 pressure attack and ultimate remain intact; no timing, duration, game or graphic changes.

### v65 — layered ceramic geometry contacts
Examined the reference's opening combo at the diamond phases (1.9–2.9s); several distinct peaks in the mixed soundtrack coincide with aperture opening, opposed flashes, transfer and closure. They are inspiration, not copied samples or isolated stems. The third strike now has thirteen independently synthesized damped tile contacts aligned to gateBeat, plus travelling edge friction and separate pressure accents. The fourth adds a falling slab's stages and separate rising-corner contacts. The light cuts also gain a lower body and softened upper edge. Peaks and duration remain bounded, gameplay and the previously approved ultimate are unchanged.

### v66 — continuous release tails
Connected normal attack sounds by adding natural, low-pressure moving granular tails to the v65 dry synthesis. Durations are .86/.72/1.53/1.34 s, synchronized to actual releases or captured geometric preparedAt. The third attack's closure now leaves a diminishing wake during the former gap before the prism; the prism starts with a soft pressure onset. The audio controller allows released sounds to overlap naturally but still stops a cancelled formation immediately, with no predicted attack. Pause/mute/reset and the original ultimate are unchanged.
The playback controller additionally corrects material clock drift (only if the media time differs substantially from event age). In a slow renderer, a released sound no longer runs out early solely because the animation's simulation clock advances slower than wall time. It seeks the existing sound, not a second strike.

### v67 — responsive buffered follow-through
A deliberately buffered next attack may begin as soon as the active strike and its important movement are complete, rather than waiting for the entire return to idle: .52/.62/1.005/.79 seconds for attacks 1–4. A single unbuffered attack keeps the previous recovery. The third gate closure still precedes the next prism; damage, charge, impact phases and the original audio assets remain unchanged. The animator blends a chained attack from the actual current pose more promptly; cancellation still blends out and clears the queued input.

### v68 — opposing aperture strikes
The gate opening now finishes near the first light peak, rather than after it. The two diamond faces have independently timed visible impacts at the left opening, right bridge arrival, left return, right reopening and central closure; three narrow directed light fronts travel on the existing world-space connection. This makes the intermediate motion readable as distinct visual strikes without adding fake damage events, new hit-stun, audio assets, or altering the approved movement path.

### v69 — target-bound resonance field
At the falling spectral sword's actual impact, a short square footprint traces outward over the real terrain, with an inset luminous edge and translucent, broken light curtains rising near the four corners. It replaces the former simple ground cross while preserving the independent curved pressure petals and the persistent sword echo. Distinct from the normal prism, this footprint fades within .68 s rather than enclosing the target. No damage, event timing, pose, or audio changes.

### v70 — tapered pressure faces
The first two world-space crescent strikes use wider tapered cyan faces and a finer white cutting edge. A short refractive lip follows their independently released arcs and dissolves before the blade. No change to impact timing, motion, sword-tip trail, damage, or audio. These faces remain world-space and expire with the original strike duration.

### v71 — a deliberate tap survives special recovery
A normal-attack tap within the final .34 s after a skill or heavy impact, or the .25 s landing recovery, is queued once and consumed when the real action finishes. Earlier wind-up taps are not retained, and movement/action cancellation, pause, damage and respawn clear the buffer. The original cast durations, strike thresholds, cooldowns, damage, charge, and audio assets are unchanged. Repeated taps in that recovery window do not add multiple automatic attacks.

### v72 — a layered recall vortex
The returned swords now release one, two or three separately expanding, slightly tilted airborne pressure ribbons on staggered beats. Each has a tapered luminous edge and translucent face, with opposed rotation; the original ground crest and vertical impact remain. The effect belongs to the captured landing location and expires within the previous recall window. No movement, timing, damage, charge, or audio change.

### v73 — expressive seal gesture
The cast now has an authored gather, rising body and sword, a directed release at the actual .63 s impact, and smooth grounded recovery. The blade stays in the physical right-hand grip and aims toward the captured skill direction; the left arm, torso, knees and scarf react independently. Camera framing and target, event durations, damage, charge and audio remain unchanged.

### v74 — suspended seal fragments
Ten small depth-tested faceted fragments rise at distinct times around the fixed seal target, gather briefly, then scatter outward as the genuine impact occurs. Their dark surfaces and restrained violet edge contrast with the existing transparent geometry without obscuring it. All fragments expire with the original skill event; no physics bodies, new damage events, movement, camera or audio changes.

### v75 — projected prism pressure refraction
A short square pressure front travels outward from the actual fourth-strike contact. Four unclamped world-space projected edges drive a separate, bounded screen-space compression/rarefaction displacement. It follows the real perspective of the square rather than an arbitrary screen-center circle; the caster remains protected by the existing body mask. The extra shader path is inactive outside the prism and invalid/near-edge-on projections are rejected. The original circular recoil is restrained during the square front. Geometry, damage, input, and audio remain unchanged.

### v76 — charged thrust choreography
The ordinary charged attack now visibly draws the sword back with the shoulders and hips, aims the actual gripped blade at the target at the existing .525-second impact, then follows through into a planted stance. The lower body no longer hangs in the generic jump pose; cloth follows the lunge. The counterattack, existing spatial effects, camera, inputs, movement, damage and sound are unchanged.

### v77 — curved charged pressure wake
Two low, staggered world-space air ribbons curl around the actual charged impact and recede at different times. Their changing height, tilted faces and blue-violet edges complement the existing two forward crescents without following the character. They expire in .72 seconds and preserve the original attack, counter, damage, movement and audio.

### v78 — charged follow-through response
A queued charged attack (both the dedicated button and a held ordinary attack) can now begin at the same hit-safe follow-through point as a normal chained strike instead of waiting for the entire return to idle. The earlier strike must already have hit; a blocked charge cannot truncate it. Duplicate queued presses, four step sizes, cancellation, and actual hit/charge/defeat outcomes are covered by tests. No damage values or sound assets changed.

### v79 — independent charged-attack sound
The charged attack has two original synthesized stereo layers: a gathering, accelerating pressure/rotor sound with low ceramic friction, and a separate heavier release with two overlapping cuts and a granular air tail. Each layer starts from its real heavy or heavystrike event, not an input prediction or enemy-hit marker, and respects pause, effects volume, drift correction and respawn. The five previous sound assets, counter, geometry, controls and gameplay are unchanged.

### v80 — suspended prism follow-through
The fourth strike no longer instantly drops the caster into a deep crouch at the prism's contact. The blade follows through and rises, the torso stays upright, and the asymmetrical legs stretch into a brief suspension before blending back to the grounded stance. Landing weight fades in during recovery; early committed chains and cancellations still blend instead of snapping. Collision, attack path, hit, charge, geometry and audio are unchanged.

### v81 — coherent ascending prism face
Following the existing descending slab and actual impact, a translucent square pane now rises from its ground seal with a tapered bevel and faint vertical tail. The original bottom outline and spatial refraction remain. The earlier central sheet and vertical edge light recede as the pane rises so the suspended character remains visible. No new damage, choreography, camera, inputs, or sound changes.

### v82 — curling second-strike follow-through
The second basic strike gains a fine, continuous, low curling filament beneath its existing two crossed cutting waves. It winds around its fixed world-space release point, then unthreads and disappears within .48 seconds; it does not follow the caster or create a new damage event. Choreography, other visual effects, camera and the seven existing sound assets remain unchanged.

### v83 — airy takeoff and finite descending blade
Three small rotating wind glyphs rise from the captured launch position and fade before the plunge. The vertical preparatory blade now descends with a finite length and moving leading tip rather than a full-height beam appearing at once. The existing aerial roll, ground impact, damage, trajectories, other effects and audio remain unchanged. No added game event, collision, or hit.

### v84 — reciprocal special-attack buffering
A deliberate press of charged attack or Seal in the final .34 seconds after the other ability's impact is retained and executed exactly once after recovery. The existing normal follow-up buffer remains intact; the last valid tap wins, early presses and unavailable cooldowns do not queue, and clear/respawn cancel. The original cast durations, damage, counter, camera, geometry and sound are unchanged.

### v85 — queued ultimate and input feedback
When fully charged, the ultimate can be explicitly queued in the final .34 seconds after the Seal or ordinary charged hit. It starts only when recovery is complete and consumes charge only at actual cast; early presses, uncharged attempts and the existing counter mode do not queue it. A small amber indicator on the corresponding control now distinguishes an accepted pending normal/special/ultimate command from an ignored press. Last valid input, expiry, cancellation and reset remain consistent. The approved ultimate choreography, damage, shaders and sound remain unchanged.

### v86 — anticipatory sword recall
During the committed aerial plunge, reachable living spectral swords brighten and their own blades carry a short upward-moving pair of luminous threads. The preview stays at each sword's world anchor, fades near the range and lifetime limits, and stops when the actual plunge ends. No movement, damage, premature recall or audio change.

### v87 — continuous departure of the recalled swords
The actual return event retains the source echo's creation time and orientation. While each sword waits its short staggered departure, its visual silhouette remains at its original location, then lifts and leans into the travelling blade during a brief overlapping transition. Logical echo consumption, recall damage, source/target, existing trajectories and all audio are unchanged.

### v88 — recall release choreography
On landing with a real sword-recall event, the caster briefly straightens and presents the free hand before opening both arms as the returning wind crests expand. The sword remains in the same hand and follows a continuous guided bearing. Movement immediately suppresses this purely visual follow-through; ordinary plunges, inputs, damage, world anchors and existing audio remain unchanged.

### v89 — deliberate mobility follow-ups
A deliberate jump or dash pressed during the last .34 seconds after the actual Seal or ordinary charged hit is remembered until recovery completes, with the same small amber pending-command indicator as other sequences. No early cast, additional damage, invulnerability or cooldown bypass. A new accepted command replaces the pending one; cancellation, defeat and reset clear it. Existing grounded/airborne restrictions and actual dash eligibility are rechecked at execution.

### v90 — contracting charged pressure arcs
The charged draw now gathers two opposed, broken champagne arcs and transparent cyan pressure sheets into the original central glyph, fading before the actual cut. A brief pressure grade increases local light and contrast during the draw. The ordinary charged hit, its world-space wake, and the separate counter/dodge effect are unchanged. No gameplay or audio changes.

### v91 — aperture's second optical beat
When the actual spatial-rupture front reaches the dominant tilted diamond, four expanding tapered luminous fins briefly cross its centre, and the optical bloom and radial rush follow that world-space point. The original ground seam, refraction direction, impact frames, camera, damage, charge, geometry lifecycle and approved audio stay intact; this second beat fades before the existing aperture resolves.

### v92 — distinct light-strike footwork
The first two normal attacks now have individually authored leg channels: a more extended leading leg and a folding trailing knee during the first cut, then an opposite extension and a soft exchange around the second crossing. The channels participate in the existing continuous combat animator and fade during recovery or cancellation. The third and fourth authored poses, physical trajectory, sword hand, hit timing, effects, and audio remain unchanged.

### v93 — independent held-control touch ownership
Each held touch control (joystick, attack, jump) is owned by its first active contact. A second contact on that same control neither replaces its direction nor produces a duplicate attack, and releasing that ignored contact cannot stop the original hold. Other controls remain independent; existing pause/cancel and keyboard behavior are unchanged.

### v94 — free-hand follow-through on light strikes
During the first cut the free hand now draws toward the chest and then opens in the opposite direction to the weapon; the second has a separate gathering gesture and outward release. These four joint channels use the same smooth blend as the previously authored sword and footwork, including interrupted attacks. The sword remains in the same hand and its path, all movement, attacks, hit timing, effects, and audio are unchanged.

### v95 — solid debris after the prism's actual impact
Ten restrained, opaque, dark faceted terrain chips lift from the fourth strike's immutable world origin only after its committed hit, then scatter, tumble and shrink toward the local ground or raised plane. Existing spectral-sword fragments and ultimate geometry retain their original materials. No extra event, hit, collision, altered slab/pose/refraction or audio.

### v96 — alternate aperture materials
The third strike's two real world-space apertures retain their existing chronology and positions, but the currently quiet aperture now has a deeper violet-glass interior and restrained rim. Its own pulse lights up the facets and cyan-white edges, while the other can remain darker before answering. This is purely a material distinction: all previous bridge fronts, physical motion, hit, audio and closing timing remain unchanged.

### v97 — receding aperture contours
When the two active third-strike faces fold inward, their former world-space positions leave two thin outline echoes, which turn, recede and dissolve independently. Main bridge pulses, geometry/timing, attack movement, hits, and sound are unchanged. The outline echoes are visual only and expire before the next major effect.

### v98 — curled pressure wake of the charged strike
The existing two world-space wake ribbons now have broader, graduated purple-blue sheets with concave rising outer crests and a distinct luminous spine, instead of adding extra rings. Their local geometry follows the terrain or elevated plane. The original stagger, expansion, lifetime, directional cut, damage, counter, and sound remain unchanged.

### v99 — winding charged core
The ordinary charged attack's inner diamonds are replaced by three spatially tilted, tapered cyan loops that contract and wind into a luminous knot before actual release. The v90 outer pressure arcs, v98 impact wake, counter's original preparation, movement and existing audio remain unchanged.

### v100 — charged-strike suspension and release pose
The ordinary charged attack's visual follow-through now includes a short wind-assisted suspension, an extended front foot and relaxed folding rear knee, and an opening free hand. The existing charge/strike and gentle return are blended on the same timeline; logical collision, actual hit/charge, cooldown, counter, camera and the seven existing sound assets remain unchanged.

### v101 — elevated resonance placement
On the sky route, an untargeted Seal now uses a reachable platform top. From a standing platform the fallback point stays within its usable rim instead of disappearing down on the terrain; an actual ground enemy retains its original target plane. The telegraph, impact and persistent sword share the exact captured point, including height. A high platform cast does not damage enemies far below it, and an aerial follow-up recalls its sword from that same height. Ground aim, cooldown, choreography, collision and audio remain unchanged.

### v102 — spectral Seal sword's winged guard
The purple Seal blade now uses the same thin swept two-fin guard while descending and while idle. Curving light facets and a tapering edge replace the short rigid crossbar, giving the stationary sword a recognisable silhouette. The other two shadow variants, actual impact and recall position, timing, physics, and sounds are unchanged.

### v103 — branching wind discharge at Seal impact
The square Seal keeps both perimeter outlines and its original short translucent corner panels. Four staggered, smoothly advancing forked wind ribs replace the rigid straight corner rays, break into a brief secondary branch, and fade on the existing impact timeline. Their position is tied to the captured field rather than the camera or hero. No added damage event, altered attack sequence, or sound.

### v104 — consistent short-hop attack response
The plunge's minimum airborne clearance is evaluated above the exact same walkable platform/terrain surface as physics, not always the terrain below. A rapid jump-and-attack tap now starts the same normal swing on a platform as on the ground, while a genuine high jump or walk off the edge can still plunge. No change to movement, landing physics, damage or effect geometry for valid plunges.

### v105 — actual ascent filaments
On takeoff, three thin cyan filaments are drawn from a bounded history of the actual upward foot positions, using the fixed takeoff orientation. Earlier samples taper and fade independently; the trace never bridges different jumps or long gaps, does not extend into a cinematic, and expires before landing. The existing floor glyphs, dive, physical trajectory, camera, attack timing and audio are unchanged.

### v106 — continuous airborne-strike landing
At the frame of a real plunge contact, the legs retain the actual last airborne strike pose instead of briefly snapping into idle IK. They ease into a shallower split-foot stance over the first 87 ms, then blend into ordinary movement. This preserves the existing somersault, blade, impact effects, physical trajectory, camera, damage, attack cooldowns, recall and audio.

### v107 — authored wind-assisted ascent pose
The first part of the ordinary jump now stretches both feet downward before folding one knee asymmetrically, opens the free arm, and lets the actual held blade trail downward then rise into a diagonal at the apex. A smooth local weight gives way to the existing fall, attack or dive pose. Blade direction respects the existing support clearance and the original grip; gameplay, camera, attack timings, geometry and audio are unchanged.

### v108 — transparent plunge pressure sheet
The same expanding, scalloped floor wave now leaves the landing area visible rather than filling it with an opaque blue-purple disc. Energy gathers in four travelling directional seams and the bright outer crest; the large vertical blade, twin fins, hit flash, staggered tongues, real landing position, movement and audio stay intact.

### v109 — all spectral sword residues on real elevated supports
The charged-strike and fourth-hit shadows now use a reachable platform top when the actual caster is standing on a high platform and their fallback point would lie more than 2.6 units below it. A point beyond the top is clamped within its usable rim. The Seal's already captured plane stays unchanged; actual strikes, target damage, timing, ground placement, lifetimes and recall count remain as before.

### v110 — a continuous focus entering the wide ultimate shot
At the existing camera cut into the distant storm, the actual raised sword tip now has a recognisable small luminous focus. Energy travels inward along the same three ribbon edges before the large pressure sheets take over. The prelude vanishes by 1.88 s and reuses the existing edge geometry instead of increasing the maximum mesh budget; camera, impact frames, timed cut, damage and audio are unchanged.

### v111 — scarlet-phase pressure folds
As the existing blade changes from blue-white to red, the three existing pressure sheets progressively roll their outer edges in opposite depth directions. Their darker violet material leaves the scarlet blade as the bright axis. The blue gathering geometry is unchanged, with no additional geometry layers, altered camera, impact frames, gameplay or audio.

### v112 — retracting light ribs along the rift
The existing narrow vertical shafts outlast the opaque fracture faces and broad curtains for a brief beat. The residual shaft tapers and retracts upward before the original 1.62-second rift geometry expires; the ground scar and camera recovery are unchanged. No extra event, added duration, hit, pose, graphical impact-frame or audio changes.

### v113 — opening cut with a stronger cyan pressure bevel
The first ordinary cut has a clearer diagonal and a concentrated translucent cyan bevel, with the detached fine lip tracking slightly farther from the cutting edge. Width and brightness ramp up at the existing release and taper with its original lifetime. The second strike and the rest of the combo, camera, inputs, damage, charge and audio remain unchanged.

### v114 — prism contact wind sheets
The two existing helices of the fourth strike carry opposed transparent curved pressure sheets that unwind outward as they rise. The light seam remains crisp, but the pressure now reads as a volume instead of two wire loops. The existing falling prism, floor seal, rebound, debris, contact time, gameplay, camera and audio remain intact.

### v115 — the geometry of the third and fourth hit follows the actual formation
The diamond crossing uses a generous horizontal corridor around the two gates, and the prism uses the floor diamond's footprint with a small allowance for the spirit's body/soft rim. Both are anchored to the captured angle, position and height, independently of Lissa's lateral movement or a later camera rotation. A spirit behind the caster but outside the displayed effect no longer takes damage; a spirit within the outer gate can now be reached. Existing damage per hit, timings, controls, knockback, camera and sound remain unchanged. The ordinary first two strokes retain their original sweep tests.

### v116 — compact-screen crossing composition
The third hit now keeps both extremes of its lateral travel visible on short, narrow logical viewports. A smoothly weighted extra pullback and partial lateral camera follow give the actor room between the fixed touch controls; the correction eases out through the follow-through, rather than snapping when the next stroke begins. The 844×390 and larger normal camera remains unchanged, and the camera uses logical layout dimensions rather than framebuffer pixels. Button positions, hit areas, actual actor travel, world-space effects, damage and sound are untouched.

### v117 — altitude-aware automatic aim
The horizontal charged attack no longer automatically turns toward spirits far below the actor on an elevated support. Without a reachable elevated target it keeps the player's facing, so the existing lunge does not unexpectedly redirect off a platform. Ordinary terrain targeting stays unchanged to allow the lunge to follow slopes. The stationary ultimate likewise ignores targets beyond its vertical damage tolerance when cast from high platforms or high in the air; deliberate stick aim still overrides automatic aim. Hit timings, movement distance, charge, geometry and audio are unchanged.

### v118 — rolling charged pressure sheath
The two world-anchored wake tails of the charged strike now open into folded, curved air surfaces with a raised bright lip and a translucent interior, instead of reading as flat circles beneath the caster. Their crest rises asymmetrically and unwinds with the original stagger and fade. The swept directional blades, shadow, hit timing, camera, charge, damage and existing sounds are unchanged. Terrain and elevated planes remain supported; the wake stays within the previous mesh budget.

### v119 — queued aerial strike after a grounded hit
A normal tap buffered after jumping during a committed ground strike's follow-through now dispatches through the normal attack selector at the chain boundary. If the actor is high enough above the actual support plane, that tap starts one aerial plunge rather than a second grounded swing in mid-air. The preceding hit still completes at its original time; short hops and all ordinary ground chains keep their timing. No new damage event, pose, sound or button is added.

### v120 — temporary sound coverage for all committed attacks
Four normal strokes, the charged lunge and the ultimate keep their seven existing audio files byte for byte. New original temporary cues cover the Seal's gathering and impact, aerial descent and actual landing, the group of returning swords, perfect dodge and the counter's gathering and release. A cue begins only with its matching game event; no enemy-hit loop, no extra sound per recalled sword, and the descent stops at landing or respawn. The existing sound setting, pause/resume and sync correction apply to every new cue. No VFX, combat timing, or damage changes in this audio-only iteration.

### v121 — distinct pressure fan in the returning cut
The secondary arc of the second normal attack opens into a broader cyan pressure fan with a shallower inclination and a luminous bevel. It concentrates on its own release, tapers during the existing travel and dissolves on the original clock. The preceding diagonal cut, underlying narrow loop, actual caster path, damage, charge, camera and all fifteen sound assets are unchanged.

### v122 — focusing aperture between the crossing gates
A compact horizontal rhombus made of transparent cyan bevels forms at the real midpoint of the two outer gates during their existing discharge peaks. Its opening remains transparent while a thin vertical ridge concentrates the crossing energy. It dissolves between pulses and before the original gates collapse; the camera, outer chambers, attack events, damage, charge and fifteen audio assets are unchanged.

### v123 — stepped prism rebound
After the fourth strike's contact, two narrower rising square pressure surfaces follow the existing ascending prism plane with a short stagger. Their translucent bevels form three distinct levels while the caster remains visible through the opening, then dissipate on the original release clock. The descending cage, floor seal, contact refraction, caster motion, damage, charge, camera and all fifteen sound assets remain unchanged.

### v124 — outward pressure fins on plunge contact
The two principal cyan fins no longer share a fixed root at the landing point. They open out from the actual impact and travel away from the vertical column along the floor wave, bending into wide translucent folded faces before fading. Their lower anchor follows the local terrain or platform; the central column, scalloped ground wave, smaller tongues, actor, cooldown, damage, charge and fifteen audio assets are unchanged.

### v125 — palm-focused opening close-up
The initial ultimate shot tightens the lens and shifts its point of interest to the luminous golden seal, preserving the original camera path and hand separation. It holds a closer insert before revealing the raised blade without changing the existing cut at 0.455 s. The next camera shots, graphic impact frames, rupture, character choreography, controls and all fifteen sound assets are untouched.

### v126 — full dash after an aerial landing
A dash tapped during the committed plunge's brief landing recovery is now buffered until horizontal movement actually unlocks. Previously the dash timer and cooldown began while the actor could not move, wasting most of the dash and making a tap appear unresponsive. The existing pending-command indicator shows the accepted input; the last valid command can replace it and reset cancels it. The dash's normal duration, speed, cooldown, effects, damage, plunge and all fifteen audio assets are unchanged.

### Планер — экспериментальная механика исследования

Удерживайте кнопку прыжка при падении, чтобы раскрыть планер, и направляйте его джойстиком. Отпустите кнопку, чтобы сложить его; воздушный удар и рывок освобождают руки. Общий запас выносливости расходуется постепенно во время парения и восстанавливается на земле. Значения скорости и расхода предварительные; боевые способности не требуют выносливости.

В западной деревне открыт небольшой павильон отдыха; пока это свободное пространство без новых заданий и наград.

На отдалённом восточном берегу спрятан необязательный кристалл в мшистой каменной нише. Для него достаточно обычного прыжка; на основную цель он не влияет.

На восточном берегу по естественному подъёму можно пешком подняться на мыс с каменным ориентиром и видом на океан, затем вернуться обратно той же тропой.

От мельницы на северо-западе можно подняться в потоке и на планере долететь до настоящего небольшого парящего островка. На нём спрятан необязательный кристалл; вернуться на основной остров можно прыжком и планированием.

### Западная расщелина, возвращение на берег и фактура троп (0.0.166)
Новая естественная расщелина — настоящий проход вдоль скал к морскому окну и обратно. При касании воды ветер возвращает героя на недавно пройденную безопасную сухую землю, не меняя здоровье и прогресс; полёт над морем не прерывается до контакта. Точка возврата хранится только до перезапуска, обычное боевое поражение не изменено. Дорожки приобрели фактуру минеральных частиц и гравия. После воздушного отзыва мечей свободная рука собирает энергию, а корпус и клинок сопровождают последующее раскрытие гребня.

### Первый морской островок (0.0.167)
На востоке от мыса появился отдельный остров с пальмами, кристаллом и восходящим потоком. До него можно долететь с мыса на планере, собрать необязательный кристалл и вернуться через поток. Обе карты показывают остров и его кристалл; граница движения расширена только для этой зоны, возврат из воды работает на обоих берегах. В третьем и четвёртом ударах добавлена независимая хореография свободной руки; трава получила мягкие холодные основания и тёплые освещённые кончики.

### Ветряная головоломка (0.0.168)
В небольшой восточной руине находятся два независимых ветряных механизма. Их можно запустить рядом с помощью кнопки или направленным силовым ударом. Включённый ротор вращается и подсвечивает канал к центральной площадке. После обоих механизмов становится доступен необязательный кристалл. Сохранение v7 хранит состояние, старые версии сохраняют весь прежний прогресс. Ближние кроны получили мягкие пятна света, а первая и вторая атаки — более выраженное движение давления вдоль лезвия разреза.

### Ветряной забег (0.0.170)
У восточного выхода с площади можно начать необязательный забег: пройти четыре кольца за восемь секунд. Следующая точка подсвечивается, карта показывает направление, пауза останавливает таймер. При первом успешном финише выдаётся 12 монет; повторный забег не дублирует награду. Прерванное или проваленное испытание можно повторить, результаты хранятся в совместимом сохранении v8. Освещение каменных платформ и плавный возврат камеры после ульты до появления полного HUD доработаны.

### Наблюдения за ветром (0.0.171)
У западного выхода с площади Лея предлагает записать показания двух флюгеров. Подойди к любому из двух в любом порядке, взаимодействуй, затем вернись за 18 монетами (однократно). Посещения и награда хранятся в совместимом сохранении v9. По необязательной тропе можно пройти без боя; карта и журнал помогают найти точки. Добавлены лёгкие перистые облака, а воздушный отзыв мечей теперь раскрывает изогнутые волны последовательно. Боевой тайминг и урон прежние.

### Врата на южный островок (0.0.172)
У центральной площади появились первые рабочие врата на отдельный небольшой остров. Они открываются после прохождения основной цели (три кристалла и активация святилища). Переход и возврат только по явной команде, на земле и вне боя; ранний повтор блокируется. Островок имеет реальный берег, цветочный холм и необязательный кристалл. Карта отображает его берег, местная миникарта приближена. Сохраняются ресурсы, кристаллы и задания, после перезапуска герой начинает на основном острове. Обычный полёт через море до врата не заменяет. Улучшены освещение скал и золотой обод идеального уклонения.

### Ветровой страж (0.0.173)
На северном лугу появилась необязательная боевая площадка с новым противником: ветровым стражем. Его янтарное кольцо заранее показывает радиус кругового импульса, от которого можно уйти шагом, перекатом или идеальным уклонением; стены и перепады высоты защищают как обычно. Страж не преследует героя до хаба, обозначен отдельным знаком на карте. Старые шесть духов, одноразовые награды и сохранения совместимы. У заряженного выпада две воздушные режущие волны раскрываются с небольшой визуальной задержкой, не меняя урон и тайминг.


### 0.0.174 — команда и убежище путешественников

- В меню паузы можно выбрать одного или двух из уже доступных героев, назначить ведущего. Состав и текущий герой сохраняются отдельно от прогресса; в бою менять состав нельзя, но быстрое переключение между двумя участниками остаётся. Общие ресурсы не сбрасываются.
- Южнее площади — уютный навес с нефритовой крышей, скамейками, путевым знаменем и дорожкой; проходы и задания сохранены.
- Четвёртый удар выпускает отдельную сферическую волну преломления воздуха из области призмы, не меняя урон, движения или тайминги.
- Дополнительная обработка материалов деревенских фасадов, крыш и деревянного декора в дневной сцене.
