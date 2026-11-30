# idrive7-ru

Русские версии приложений для BMW iDrive 7 (MGU Store). Источник в Магазине: `shakhid/idrive7-ru`.

## Приложения

| Приложение | Версия | Основа |
|---|---|---|
| **Cluster+** — приборка и HUD в стиле Stock+ | 0.9.3 | [chyiz/idrive7-cluster-plus](https://github.com/chyiz/idrive7-cluster-plus) 0.9.3 |
| **Cockpit** — приборы, динамометр, сиденья, M View, поездки, подсветка (оригинал, русский перевод) | 3.1.7 | [snorkmitzumi/idrive-apps](https://github.com/snorkmitzumi/idrive-apps) 3.1.7 |
| **Cockpit +** — тот же Cockpit, переделанный мной: стоимость топлива, карточка «Поездка» | 1.3.2 | Cockpit snorkmitzumi 3.1.7, доработка shakhid |
| **System Monitor** — что занимает память и процессор головного устройства | 1.0.9 | [hexlay/idrive7-system-monitor](https://github.com/hexlay/idrive7-system-monitor) 1.0.9 |
| **iDrive Monitor** — нагрузка процессора и памяти головного устройства и уведомление, когда ресурсов не хватает | 1.0.6 | [JustAnotherPU/mgu-apps](https://github.com/JustAnotherPU/mgu-apps) 1.0.6 |
| **Side View** — камера со стороны поворотника на приборке | 0.5.4 | [M850i-amn/idrive7-apps](https://github.com/M850i-amn/idrive7-apps) 0.5.4 |
| **Настройка подсветки** (Ambient config) — любой цвет подсветки салона, анимации, свой вид для каждого режима движения | 2.8.5 | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) 2.8.5 |
| **Диагностика ошибок** (Fault Scanner) — чтение и сброс ошибок всех блоков, сообщения Check Control | 2.15.4 | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) 2.15.4 |
| **eDrive** — запас хода на электротяге, батарея, зарядки, виджет главного экрана | 2.11.12 | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) 2.11.12 |
| **Живые данные** (Live Data) — живые данные блоков, бортовой компьютер, свои экраны, виджет | 1.2.5 | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) 1.2.5 |
| **Redline** — тахометр, индикаторы переключения, HUD | 2.1.5 | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) 2.1.5 |
| **Настройка двигателя** (Engine Config) — заслонка выхлопа, карты двигателя BM3 / MHD | 0.9.19 | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) 0.9.19 |

## Установка через MGU Store

1. В MGU Store: **Settings → Add source**, ввести `shakhid/idrive7-ru`, канал **Releases**.
2. Вкладка **Store** (или **Settings → Check now**), выбрать **Cluster+**, **Cockpit**, **Cockpit +**, **System Monitor**, **iDrive Monitor**, **Side View**, **Настройка подсветки**, **Диагностика ошибок**, **eDrive**, **Живые данные**, **Redline** или **Настройка двигателя**, **Install**.
3. Для Cluster+ нужен `cluster-render` не ниже 0.4.0 (источник `robertnisipeanu/idrive-apps`). Ambient config, Fault Scanner, eDrive, Live Data, Redline и Engine Config требуют `idrive7-renderd` (2.1.15 или 2.1.18) и `mgu-inputgate` 1.1.0: их ставит источник cauliflowermossgrape, он должен быть добавлен в MGU Store. Приложения тех же авторов без перевода ставятся оттуда же, поэтому ставьте только одну версию каждого.

Без интернета: файлы `catalog.json`, `cluster_metrics.png` (релиз `catalog`) и `cluster_metrics@<версия>.tgz` (релиз `cluster_metrics@<версия>`)
положить на USB в папку `mgu-repo/idrive7-ru/` и ставить из **MGU Store → USB**.

## Язык

Пакеты из Releases двуязычные: русский интерфейс включается, когда язык головного устройства — русский, при любом другом
остаётся английский (HMI-сигнал `currentDisplayLanguage`, переключение на лету). Механизм взят у
[DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) (`ru/auto_language/`, MIT) и подключается сборкой `ru/build_auto.py`.
Сборка из канала `main` (`mgu-repo.json`) остаётся только русской.

## Выпуск версии

Тег `cluster_metrics@<x.y.z>` (например `cluster_metrics@0.9.3`) запускает GitHub Actions «Publish MGU Store Release»:
собирает пакет без `oap-sdk`, публикует его в релиз с тем же именем и обновляет общий релиз `catalog`.
Версия в теге должна совпадать с версией в `app.json`. Локально: `node release/build_catalog.js` (результат в `out/`).

## Структура репозитория

```
apps/cluster_metrics/   исходники Cluster+ (русская версия chyiz)
third_party/            копии оригиналов авторов (с их kit и лицензиями), из них собираются остальные приложения
  cauliflowermossgrape-idrive7-apps/   общий kit для Cluster+
  snorkmitzumi-idrive-apps/            Cockpit и Cockpit +
  hexlay-idrive7-system-monitor/       System Monitor
  justanotherpu-mgu-apps/              iDrive Monitor
  m850i-amn-idrive7-apps/              Side View и amn-sideview-cam
  cauliflowermossgrape-apps/           Ambient config, Fault Scanner, eDrive, Live Data, Redline, Engine Config
ru/                     скрипты перевода (apply_*.py) и сборка с автоматическим языком
release/                сборка каталога MGU Store
docs/                   скриншоты
test/ unreleased/ shared/ scripts/ bench/   тесты и вспомогательное
```

## Как устроен перевод

* Перевод лежит в `ru/translations.py` (словарь EN → RU, единицы, версия).
* `ru/apply_ru.py` накладывает его на исходники. Повторный запуск безопасен; `--check` только проверяет.
  Скрипт добавляет слова в `kit/runtime/locales/ru.json`, кладёт кириллический атлас в `kit/runtime/fonts/cyrillic.json`,
  правит версию, описание и ссылку в `app.json`, ставит сборку `--language ru` в `mgu-repo.json` и правит ожидания автотестов.
* Перевод: приборка, HUD, предупреждения, меню и настройки; единицы км, км/ч, кВт, кВт·ч/100км, л/100км, об/мин, бар.
  Диагностика («Live Telemetry & Diagnostics») оставлена на английском. Названия треков, исполнители и названия дорог не переводятся.
* Набор `third_party/cauliflowermossgrape-idrive7-apps` — форк chyiz (коммит 83977e4) без `docs/third_party` и лишних программ.
  `node_modules/jpeg-js` закоммичен: он нужен при сборке на головном устройстве.

## Cluster+

Приборка и HUD в стиле Stock+: показывает данные машины на экране приборной панели и на проекции. Автор оригинала — chyiz.

* Перевод: приборка, HUD, предупреждения, меню и настройки. Текст на самой приборке (подписи на наложении) тоже русский. Названия треков, исполнители и дороги не переводятся, диагностика остаётся на английском.
* Нужна утилита `cluster-render` (не ниже 0.4.0): Магазин ставит её вместе с приложением.
* Как устроен перевод — в разделе выше; обновление до новой версии оригинала — в разделе «Обновление до новой версии Cluster+».

Скриншоты chyiz, на которых английский текст заменён русским (подписи в рамках и надписи на приборке; правка картинок, не снимки из машины). Английские оригиналы — в репозитории chyiz:

| | |
|---|---|
| ![Движение](docs/screenshots/cluster_plus_driving.jpg) | ![Предупреждения](docs/screenshots/cluster_plus_alerts.jpg) |
| ![Зарядка](docs/screenshots/cluster_plus_charging.jpg) | ![HUD: подсказки](docs/screenshots/cluster_plus_hud_guide.jpg) |
| ![HUD: навигация](docs/screenshots/cluster_plus_hud_navigation.jpg) | |

## Cockpit

Cockpit (оригинал snorkmitzumi, мой русский перевод): несколько программ в одной, по вкладкам (автор оригинала — snorkmitzumi; код взят из программ cauliflowermossgrape и собран на его наборе kit, MIT):

| Вкладка | Откуда |
|---|---|
| Движение (Driving) | M Vitals: обороты, наддув, скорость, мощность, момент, xDrive, батареи 48 В и 12 В |
| Динамика (Performance) | Virtual Dyno (динамометр) и Drag Timer (таймер разгона) |
| Сиденья (Seats) | свой код snorkmitzumi: положение сидений, память 1–3, облегчённый вход |
| M View | свой код: температуры масла, ОЖ, коробки и впуска, топливные коррекции, угол зажигания, пропуски по цилиндрам |
| Поездки (Trips) | журнал поездок и итоги за месяц |
| Батареи (Batteries) | добавлена мной по образцу eDrive: высоковольтная тяговая батарея (заряд %, энергия кВт·ч, мощность, напряжение, состояние, температура) и батарея 12 В (заряд, напряжение, ток, состояние, температура). Истории зарядов нет. Вторая 12 В батарея (вспомогательная) пока не читается: eDrive её тоже не показывает. Ёмкость новой батареи — настройка «Высоковольтная батарея: ёмкость новой» (12 кВт·ч по умолчанию); вкладку можно выключить |
| Подсветка, Анимации, Режимы (Ambient, Animations, Modes) | Ambient config: цвета, анимации, режимы движения (без «Favourites» и стробоскопа) |

Подсветка работает с запуска машины, даже когда приложение закрыто. Если стоит и Ambient config, подсветкой управляет та программа, что запустилась первой.

* Исходники — `third_party/snorkmitzumi-idrive-apps/` (копия `snorkmitzumi/idrive-apps` 3.1.7, лицензия PolyForm Noncommercial: только некоммерческое использование).
* Перевод — `ru/cockpit_translations.py`, наложение — `python3 ru/apply_cockpit.py` (`--check` проверяет).
  Добавляет слова в `kit/runtime/locales/ru.json`, убирает суффикс `-ru.1` у версии, версия как у оригинала (**3.1.7**), при новой версии оригинала меняется `UPSTREAM_VERSION`.
* Сборка: `cd third_party/snorkmitzumi-idrive-apps && python3 kit/tools/build.py cockpit_combo --language ru --no-sdk`; тесты — `kit/tools/test_*.js`.
* Релиз: тег `cockpit_combo@3.1.7`. Строки только для журнала и технические идентификаторы остаются английскими.

Скриншоты с русским переводом (оригинальные кадры snorkmitzumi, отрисованные заново по-русски на тех же демо-данных; не из машины). Английские оригиналы — в репозитории snorkmitzumi.

| | |
|---|---|
| ![Движение](docs/screenshots/cockpit_ru_driving.jpg) | ![Поездки](docs/screenshots/cockpit_ru_trips.jpg) |
| ![Динамика](docs/screenshots/cockpit_ru_performance.jpg) | ![Сиденья](docs/screenshots/cockpit_ru_seats.jpg) |
| ![M View](docs/screenshots/cockpit_ru_mview.jpg) | ![Подсветка](docs/screenshots/cockpit_ru_ambient.jpg) |

## Cockpit +

Cockpit + — отдельное приложение, **переделанное мной (shakhid)** из Cockpit snorkmitzumi (оригинал остаётся отдельным приложением «Cockpit», можно ставить любое). Вкладки те же: несколько программ в одной, по вкладкам (автор оригинала — snorkmitzumi; код взят из программ cauliflowermossgrape и собран на его наборе kit, MIT):

Скриншоты (отрисованы кодом программы на демоданных, не фото из машины):

| Движение | Поездки |
|:---:|:---:|
| ![Движение](docs/screenshots/cockpit_plus_driving.jpg) | ![Поездки](docs/screenshots/cockpit_plus_trips.jpg) |

| Динамика | Сиденья |
|:---:|:---:|
| ![Динамика](docs/screenshots/cockpit_plus_performance.jpg) | ![Сиденья](docs/screenshots/cockpit_plus_seats.jpg) |

| M View | Подсветка |
|:---:|:---:|
| ![M View](docs/screenshots/cockpit_plus_mview.jpg) | ![Подсветка](docs/screenshots/cockpit_plus_ambient.jpg) |

Окно «Цена топлива» (внизу Настроек):

![Цена топлива](docs/screenshots/cockpit_plus_fuel_price.jpg)

В оригинальном Cockpit те же вкладки, кроме карточки «Поездка» на вкладке «Движение» и стоимости топлива.

| Вкладка | Откуда |
|---|---|
| Движение (Driving) | M Vitals: обороты, наддув, скорость, мощность, момент, батареи 48 В и 12 В (на гибриде без 48 В вместо неё тяговая, высоковольтная батарея); третья карточка «Поездка» вместо xDrive (расход сейчас, путь, время, топливо, стоимость, сегодня, месяц; шины справа сверху) |
| Динамика (Performance) | Virtual Dyno (динамометр) и Drag Timer (таймер разгона) |
| Сиденья (Seats) | свой код snorkmitzumi: положение сидений, память 1–3, облегчённый вход |
| M View | свой код: температуры масла, ОЖ, коробки и впуска, топливные коррекции, угол зажигания, пропуски по цилиндрам |
| Поездки (Trips) | топливо и стоимость поездки считаются по расходу топлива (как в Live Data, есть и на коротких поездках); последние 5 поездок (как в Live Data) и итоги за сегодня, 7 дней, 30 дней и всё время (итоги не пропадают, когда старые поездки уходят из списка), «с заправки»; добавлена цена литра (настройка «Стоимость топлива») и стоимость поездки, списка, месяца и «с заправки» |
| Подсветка, Анимации, Режимы (Ambient, Animations, Modes) | Ambient config: цвета, анимации, режимы движения (без «Favourites» и стробоскопа) |

Подсветка работает с запуска машины, даже когда приложение закрыто. Если стоит и Ambient config, подсветкой управляет та программа, что запустилась первой.

* Что добавлено относительно оригинала (3.1.7): карточка «Поездка» вместо xDrive (настройка xDrive удалена), цена топлива задаётся окном «Цена топлива» (внизу настроек, как в Live Data: кнопки до сотых и контроллер), валюта в настройках, стоимость во вкладке «Поездки», русские единицы, даты и время. Мгновенный расход считается по счётчику впрыска, как в Live Data cauliflowermossgrape (MIT): коэффициент «литров на импульс» программа выводит сама, сверяя счётчик с расходом, который сам блок двигателя (DME) отдаёт по OBD 5E (как в Live Data, это происходит и при закрытой программе, пока двигатель работает и коэффициент ещё не выведен: один запрос в секунду, только чтение); пока коэффициент не выведен (около 10 согласованных замеров, это минуты езды), показывается расход самого блока двигателя. Если блок двигателя не отвечает на 5E, коэффициент выводится по уровню бака из завершённых поездок (от 5 л и 50 км): до первой такой поездки расход показывает «--», до трёх поездок — со знаком «~». Уровень бака целыми литрами, поэтому стоимость коротких поездок грубая; месяц и «с заправки» считаются по текущей цене.
* Исходники — `third_party/snorkmitzumi-idrive-apps/apps/cockpit_plus/` (из `apps/cockpit_combo` оригинала `snorkmitzumi/idrive-apps` 3.1.7, лицензия PolyForm Noncommercial: только некоммерческое использование).
* Перевод — `ru/cockpit_translations.py`, наложение — `python3 ru/apply_cockpit.py` (`--check` проверяет).
  Добавляет слова в `kit/runtime/locales/ru.json`, убирает суффикс `-ru.1` у версии, версия 1.1.0.
* Сборка: `cd third_party/snorkmitzumi-idrive-apps && python3 kit/tools/build.py cockpit_plus --language ru --no-sdk`; тесты — `kit/tools/test_*.js`.
* Релиз: тег `cockpit_plus@1.3.2`. Строки только для журнала и технические идентификаторы остаются английскими.

## System Monitor

Монитор активности головного устройства: что занимает память и процессор. Обзор, нагрузка по ядрам и температура, а также все приложения и программы с их памятью и её приростом за последние 3 минуты (так легко заметить утечку). Автор оригинала — hexlay.

Скриншоты (отрисованы кодом программы на демоданных, не фото из машины):

| Обзор | Процессор |
|:---:|:---:|
| ![Обзор](docs/screenshots/sys_monitor_overview.jpg) | ![Процессор](docs/screenshots/sys_monitor_processor.jpg) |

| Процессы | Сведения о приложении |
|:---:|:---:|
| ![Процессы](docs/screenshots/sys_monitor_processes.jpg) | ![Сведения](docs/screenshots/sys_monitor_details.jpg) |

* Исходники — `third_party/hexlay-idrive7-system-monitor/` (копия нужных частей `hexlay/idrive7-system-monitor` 1.0.9, лицензия GPL-3.0-or-later; набор kit cauliflowermossgrape — MIT, `LICENSE.MIT`).
* Читает только `/proc` и `/sys`: ничего не останавливает и не меняет, без интернета и без сигналов машины. Работает, только пока открыто на экране.
* Нужны утилиты `idrive7-renderd` и `mgu-inputgate` (источник `cauliflowermossgrape/idrive7-apps`).
* Перевод — `ru/sysmonitor_translations.py`, наложение — `python3 ru/apply_sysmonitor.py` (`--check` проверяет). Скрипт добавляет словарь и кириллический шрифт, формы по числу («1 процесс, 2 процесса, 5 процессов»), единицы МБ, ГБ, ГГц, ч, мин. Имена процессов и команды не переводятся.
* Язык выбирается автоматически: русский при русском языке машины, иначе английский. Версия как у оригинала (**1.0.9**).
* Сборка: `python3 ru/build_auto.py third_party/hexlay-idrive7-system-monitor sys_monitor --no-sdk`. Релиз: тег `sys_monitor@1.0.9`. Проверка отрисовки: `node third_party/hexlay-idrive7-system-monitor/kit/tools/test_sys_monitor_layout.js <папка>` (сохраняет все страницы в PNG).

## iDrive Monitor

Короткий монитор нагрузки головного устройства: процессор, свободная память, память приложений относительно лимита, своп и частота графики на одной странице. Когда iDrive не хватает ресурсов (процессор 90 % и выше 30 секунд, меньше 500 МБ свободно, приложения упёрлись в лимит памяти), показывает короткое уведомление, не чаще раза в 10 минут и не при движении задним ходом. Запускается вместе с головным устройством. Автор оригинала — JustAnotherPU.

Скриншоты (страница приложения, отрисована кодом программы на демоданных, не фото из машины; без рамки экрана головного устройства):

| Ресурсов хватает | Не хватает ресурсов |
|:---:|:---:|
| ![Ресурсов хватает](docs/screenshots/jap_sysmon_quiet.jpg) | ![Не хватает ресурсов](docs/screenshots/jap_sysmon_short.jpg) |

![Тема Night Amber](docs/screenshots/jap_sysmon_amber.jpg)

* Исходники — `third_party/justanotherpu-mgu-apps/` (копия нужных частей `JustAnotherPU/mgu-apps` 1.0.6, лицензия MIT; набор kit cauliflowermossgrape — MIT, `kit/LICENSE`). Утилиты `wireproxy` и Node.js 22 из того репозитория не входят.
* Читает три небольших системных файла каждые 10 секунд, ничего не меняет. Пороги заданы автором и подобраны на одной машине (X5 xDrive45e G05): на 530e они могут оказаться неудачными.
* Нужны утилиты `mgu-render` и `mgu-inputgate` (из источников Магазина).
* Перевод — `ru/japsysmon_translations.py`, наложение — `python3 ru/apply_japsysmon.py` (`--check` проверяет). Скрипт добавляет словарь и кириллический шрифт, единицы МБ и МГц, переводит тексты уведомления, собираемые в коде из кусков.
* Язык выбирается автоматически: русский при русском языке машины, иначе английский. Версия как у оригинала (**1.0.6**).
* Сборка: `python3 ru/build_auto.py third_party/justanotherpu-mgu-apps jap_sysmon --no-sdk`. Релиз: тег `jap_sysmon@1.0.6`. Тест оригинала: `node third_party/justanotherpu-mgu-apps/kit/tools/test_sysmon.js`.

## Side View

Камера со стороны включённого поворотника показывается в центре приборки (левый поворотник — левая камера, правый — правая, без поворотника — передняя). Автор оригинала — M850i-amn.

* Исходники — `third_party/m850i-amn-idrive7-apps/` (копия нужных частей `M850i-amn/idrive7-apps` 0.5.4; приложение и набор kit — MIT).
* **Утилита.** Оригинал ставит вместе с собой утилиту **Side View camera** (`amn-sideview-cam` 0.2.0): она принимает видео камер, декодирует его на GPU и рисует в центре приборки. Здесь она тоже выпускается и ставится вместе с приложением (`requires` в `app.json`), отдельно ничего добавлять не нужно. Лицензия утилиты — GPL-3.0-or-later (это `waze-on-cluster` Роберта Нисипяну с ночным видом от M850i-amn), её исходники лежат рядом: `third_party/m850i-amn-idrive7-apps/native/amn-sideview-cam/vendor`; бинарник тот же, что у автора (sha256 в `amn-sideview-cam.sha256`).
* Нужны: машина с камерами 360° (Surround View), утилиты `cluster-render` (не ниже 0.5.3) и `mgu-deploy` (источник `robertnisipeanu/idrive-apps`).
* Перевод — `ru/sideview_translations.py`, наложение — `python3 ru/apply_sideview.py` (`--check` проверяет). У Side View свой старый набор kit без русского: скрипт добавляет словарь, кириллический шрифт и выбор языка. Служебные строки («Проверка авто», журнал) остаются английскими.
* Язык выбирается автоматически: русский при русском языке машины, иначе английский. Панель на приборке рисуется при включении поворотника; если язык сменился уже после этого, надпись обновится при следующем включении.
* Сборка: `python3 ru/build_auto.py third_party/m850i-amn-idrive7-apps amn_sideview --no-sdk`. Релиз: теги `amn_sideview@0.5.4` и `amn-sideview-cam@0.2.0` (оба нужны каталогу). Утилита пакуется `release/pack_tool.py` так же, как `deploy/hu artifact` из `robertnisipeanu/mgu-store`.

## Ambient config, Fault Scanner, eDrive, Live Data, Redline, Engine Config

* Оригинал — [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps), лицензия MIT; версии те же, что у автора (коммит в `third_party/cauliflowermossgrape-apps/UPSTREAM_COMMIT`).
* В оригинале уже есть русский словарь и база кодов ошибок для Fault Scanner (перевод Ивана, GitHub Fieldistor, его подпись остаётся в русской версии). Здесь добавлено около 640 недостающих строк (названия зон подсветки, настройки Redline, сообщения Fault Scanner, Live Data, Engine Config) и сделана двуязычная сборка: русский, если язык головного устройства русский, иначе английский.
* Названия в Магазине русские, как у DarkMuse1/idrive7-apps-ru: Настройка подсветки, Диагностика ошибок, eDrive, Живые данные, Redline, Настройка двигателя; описания тоже русские. Идентификаторы пакетов те же, что у автора.
* Исходники — `third_party/cauliflowermossgrape-apps/` (нужные части оригинала), доработка — `ru/apply_cmg.py` и `ru/cmg_translations.py`. Сборка: `python3 ru/build_auto.py third_party/cauliflowermossgrape-apps <id> --no-sdk`. Релиз: теги `ambient_config@2.8.5`, `dtc_scanner@2.15.4`, `edrive@2.11.12`, `live_data@1.2.5`, `redline@2.1.5`, `live_adjustments@0.9.19` (идентификаторы такие же, как у автора).
* Ambient config и Engine Config пишут в блоки автомобиля, Fault Scanner умеет сбрасывать ошибки: пользуйтесь осознанно, как и с оригиналом.

## Версия

Версия Cluster+ совпадает с оригиналом (**0.9.3**), Cockpit — **3.1.7** (как у оригинала), Cockpit + — **1.3.2**. При новой версии оригинала меняется `UPSTREAM_VERSION`.

## Обновление до новой версии Cluster+

1. Заменить `apps/cluster_metrics` и при необходимости `third_party/cauliflowermossgrape-idrive7-apps` свежими файлами chyiz.
2. `python3 ru/apply_ru.py`  (если upstream изменил строки кода, скрипт скажет, какой фрагмент не найден)
3. `npm ci && npm test && npm run build` — пакет появится в `dist/`.

## Авторы и кто что сделал

Это не оригинальные программы: здесь русские версии чужих приложений, часть из них доработана. Все права на оригиналы у их авторов.

| Что | Автор оригинала | Что сделал shakhid |
|---|---|---|
| Cluster+ | [chyiz](https://github.com/chyiz/idrive7-cluster-plus) | русский перевод |
| Cockpit | [snorkmitzumi](https://github.com/snorkmitzumi/idrive-apps) (вкладки собраны из кода cauliflowermossgrape) | **переделал** в отдельное приложение Cockpit +: карточка «Поездка» вместо xDrive, цена топлива и стоимость в «Поездках», русский перевод |
| System Monitor | [hexlay](https://github.com/hexlay/idrive7-system-monitor) (GPL-3.0-or-later; набор kit — cauliflowermossgrape, MIT) | русский перевод |
| iDrive Monitor | [JustAnotherPU](https://github.com/JustAnotherPU/mgu-apps) (MIT) | русский перевод |
| Side View и утилита Side View camera | [M850i-amn](https://github.com/M850i-amn/idrive7-apps) | русский перевод |
| Набор kit, Ambient config, Fault Scanner, eDrive, Live Data, Redline, Engine Config, M Vitals, Virtual Dyno, Drag Timer | [cauliflowermossgrape](https://github.com/cauliflowermossgrape/idrive7-apps) (MIT) | для шести приложений: русские версии (недостающие строки, двуязычная сборка); остальные использованы как основа |
| Автоматический выбор языка | [DarkMuse1](https://github.com/DarkMuse1/idrive7-apps-ru) (MIT) | подключён сборкой |
| Утилиты `cluster-render`, `mgu-deploy` | [robertnisipeanu](https://github.com/robertnisipeanu/idrive-apps) | не входят, нужны для работы |

Cockpit + доработан мной (shakhid) на основе Cockpit snorkmitzumi 3.1.7; код расхода топлива по счётчику впрыска написан заново по идее из Live Data cauliflowermossgrape. Cockpit + не является продуктом snorkmitzumi, вопросы по нему — сюда, в `shakhid/idrive7-ru`.

## Лицензия

GPL-3.0 (как у Cluster+). Автор Cluster+ — chyiz; набор и приложения cauliflowermossgrape — Ambient config, Fault Scanner, eDrive, Live Data, Redline, Engine Config (MIT); Cockpit — snorkmitzumi (PolyForm Noncommercial); System Monitor — hexlay (GPL-3.0-or-later); iDrive Monitor — JustAnotherPU (MIT); Side View — M850i-amn (MIT); русский перевод и доработка Cockpit + — shakhid. Подробнее — в разделе «Авторы» выше.
