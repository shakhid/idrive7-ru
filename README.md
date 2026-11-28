# idrive7-ru

Русские версии приложений для BMW iDrive 7 (MGU Store). Источник в Магазине: `shakhid/idrive7-ru`.
Всё ещё не протестированы на машине!!!!

## Приложения

| Приложение | Версия | Основа |
|---|---|---|
| **Cluster+** — приборка и HUD в стиле Stock+ | 0.9.3 | [chyiz/idrive7-cluster-plus](https://github.com/chyiz/idrive7-cluster-plus) 0.9.3 |
| **Cockpit** — приборы, динамометр, сиденья, M View, поездки, подсветка | 3.1.5 | [snorkmitzumi/idrive-apps](https://github.com/snorkmitzumi/idrive-apps) 3.1.5 |
| **Side View** — камера со стороны поворотника на приборке | 0.5.4 | [M850i-amn/idrive7-apps](https://github.com/M850i-amn/idrive7-apps) 0.5.4 |

> Не проверялось в машине. Тестировалось только автотестами (27 тестов chyiz проходят) и на измерении ширины русских подписей.

## Установка через MGU Store

1. В MGU Store: **Settings → Add source**, ввести `shakhid/idrive7-ru`, канал **Releases**.
2. Вкладка **Store** (или **Settings → Check now**), выбрать **Cluster+**, **Cockpit** или **Side View**, **Install**.
3. Нужен `cluster-render` не ниже 0.4.0 (источник `robertnisipeanu/idrive-apps`).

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

## Как устроен перевод

* Перевод лежит в `ru/translations.py` (словарь EN → RU, единицы, версия).
* `ru/apply_ru.py` накладывает его на исходники. Повторный запуск безопасен; `--check` только проверяет.
  Скрипт добавляет слова в `kit/runtime/locales/ru.json`, кладёт кириллический атлас в `kit/runtime/fonts/cyrillic.json`,
  правит версию, описание и ссылку в `app.json`, ставит сборку `--language ru` в `mgu-repo.json` и правит ожидания автотестов.
* Перевод: приборка, HUD, предупреждения, меню и настройки; единицы км, км/ч, кВт, кВт·ч/100км, л/100км, об/мин, бар.
  Диагностика («Live Telemetry & Diagnostics») оставлена на английском. Названия треков, исполнители и названия дорог не переводятся.
* Набор `vendor/cauliflowermossgrape-idrive7-apps` — форк chyiz (коммит 83977e4) без `docs/third_party` и лишних программ.
  `node_modules/jpeg-js` закоммичен: он нужен при сборке на головном устройстве.

## Cockpit

Cockpit — несколько программ в одной, по вкладкам (автор оригинала — snorkmitzumi; код взят из программ cauliflowermossgrape и собран на его наборе kit, MIT):

| Вкладка | Откуда |
|---|---|
| Движение (Driving) | M Vitals: обороты, наддув, скорость, мощность, момент, xDrive, батареи 48 В и 12 В |
| Динамика (Performance) | Virtual Dyno (динамометр) и Drag Timer (таймер разгона) |
| Сиденья (Seats) | свой код snorkmitzumi: положение сидений, память 1–3, облегчённый вход |
| M View | свой код: температуры масла, ОЖ, коробки и впуска, топливные коррекции, угол зажигания, пропуски по цилиндрам |
| Поездки (Trips) | свой код: журнал поездок и итоги за месяц |
| Подсветка, Анимации, Режимы (Ambient, Animations, Modes) | Ambient config: цвета, анимации, режимы движения (без «Favourites» и стробоскопа) |

Подсветка работает с запуска машины, даже когда приложение закрыто. Если стоит и Ambient config, подсветкой управляет та программа, что запустилась первой.

* Исходники — `snorkmitzumi-idrive-apps/` (копия `snorkmitzumi/idrive-apps` 3.1.5, лицензия PolyForm Noncommercial: только некоммерческое использование).
* Перевод — `ru/cockpit_translations.py`, наложение — `python3 ru/apply_cockpit.py` (`--check` проверяет).
  Добавляет слова в `kit/runtime/locales/ru.json`, убирает суффикс `-ru.1` у версии, версия такая же, как у оригинала (**3.1.5**).
* Сборка: `cd snorkmitzumi-idrive-apps && python3 kit/tools/build.py cockpit_combo --language ru --no-sdk`; тесты — `kit/tools/test_*.js`.
* Релиз: тег `cockpit_combo@3.1.5`. Строки только для журнала и технические идентификаторы остаются английскими.

## Side View

Камера со стороны включённого поворотника показывается в центре приборки (левый поворотник — левая камера, правый — правая, без поворотника — передняя). Автор оригинала — M850i-amn.

* Исходники — `m850i-amn-idrive7-apps/` (копия нужных частей `M850i-amn/idrive7-apps` 0.5.4; приложение и набор kit — MIT).
* **Утилита.** Оригинал ставит вместе с собой утилиту **Side View camera** (`amn-sideview-cam` 0.2.0): она принимает видео камер, декодирует его на GPU и рисует в центре приборки. Здесь она тоже выпускается и ставится вместе с приложением (`requires` в `app.json`), отдельно ничего добавлять не нужно. Лицензия утилиты — GPL-3.0-or-later (это `waze-on-cluster` Роберта Нисипяну с ночным видом от M850i-amn), её исходники лежат рядом: `m850i-amn-idrive7-apps/native/amn-sideview-cam/vendor`; бинарник тот же, что у автора (sha256 в `amn-sideview-cam.sha256`).
* Нужны: машина с камерами 360° (Surround View), утилиты `cluster-render` (не ниже 0.5.3) и `mgu-deploy` (источник `robertnisipeanu/idrive-apps`).
* Перевод — `ru/sideview_translations.py`, наложение — `python3 ru/apply_sideview.py` (`--check` проверяет). У Side View свой старый набор kit без русского: скрипт добавляет словарь, кириллический шрифт и выбор языка. Служебные строки («Проверка авто», журнал) остаются английскими.
* Язык выбирается автоматически: русский при русском языке машины, иначе английский. Панель на приборке рисуется при включении поворотника; если язык сменился уже после этого, надпись обновится при следующем включении.
* Сборка: `python3 ru/build_auto.py m850i-amn-idrive7-apps amn_sideview --no-sdk`. Релиз: теги `amn_sideview@0.5.4` и `amn-sideview-cam@0.2.0` (оба нужны каталогу). Утилита пакуется `release/pack_tool.py` так же, как `deploy/hu artifact` из `robertnisipeanu/mgu-store`.

## HUD signals (приложение настроек)

Служба `mlurker-hud-signals` ([mlurker/bmw-idrive7-apps](https://github.com/mlurker/bmw-idrive7-apps), GPL-3.0) рисует поворотники, слепую зону и показания на HUD, но экрана у неё нет.
Приложение `unreleased/hud_signals` (в магазин не выпускается, не работает на машине) — окно настроек: размер, расстояние между стрелками, сдвиг, яркость, цвет, слепая зона, показания и предпросмотр HUD.
Оно пишет `/var/opt/mlurker-hud-signals/mlurker-hud-signals.local.conf` и `place` (положение применяется сразу; размер, цвет, яркость и включение — после перезапуска службы).
Расчёт в `unreleased/hud_signals/plan.js`, тесты `node test/hud_signals_test.js`. Службу нужно ставить отдельно (источник `mlurker/bmw-idrive7-apps`).

## Версия

Версия русской сборки совпадает с версией оригинала: Cluster+ **0.9.3**, Cockpit **3.1.5**. При новой версии оригинала меняется `UPSTREAM_VERSION`.

## Обновление до новой версии Cluster+

1. Заменить `apps/cluster_metrics` и при необходимости `vendor/...` свежими файлами chyiz.
2. `python3 ru/apply_ru.py`  (если upstream изменил строки кода, скрипт скажет, какой фрагмент не найден)
3. `npm ci && npm test && npm run build` — пакет появится в `dist/`.

## Лицензия

GPL-3.0 (как у Cluster+). Автор Cluster+ — chyiz; набор — cauliflowermossgrape (MIT); русский перевод — shakhid.
