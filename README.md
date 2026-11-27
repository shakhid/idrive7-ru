# idrive7-ru

Русские версии приложений для BMW iDrive 7 (MGU Store). Источник в Магазине: `shakhid/idrive7-ru`.

## Приложения

| Приложение | Версия | Основа |
|---|---|---|
| **Cluster+** — приборка и HUD в стиле Stock+ | 0.9.31 | [chyiz/idrive7-cluster-plus](https://github.com/chyiz/idrive7-cluster-plus) 0.9.3 |
| **Cockpit** — приборы, динамометр, сиденья, M View, поездки, подсветка | 3.1.21 | [snorkmitzumi/idrive-apps](https://github.com/snorkmitzumi/idrive-apps) 3.1.2 |

> Не проверялось в машине. Тестировалось только автотестами (27 тестов chyiz проходят) и на измерении ширины русских подписей.

## Установка через MGU Store

1. В MGU Store: **Settings → Add source**, ввести `shakhid/idrive7-ru`, канал **Releases**.
2. Вкладка **Store** (или **Settings → Check now**), выбрать **Cluster+** или **Cockpit**, **Install**.
3. Нужен `cluster-render` не ниже 0.4.0 (источник `robertnisipeanu/idrive-apps`).

Без интернета: файлы `catalog.json`, `cluster_metrics.png` (релиз `catalog`) и `cluster_metrics@<версия>.tgz` (релиз `cluster_metrics@<версия>`)
положить на USB в папку `mgu-repo/idrive7-ru/` и ставить из **MGU Store → USB**.

## Язык

Пакеты из Releases двуязычные: русский интерфейс включается, когда язык головного устройства — русский, при любом другом
остаётся английский (HMI-сигнал `currentDisplayLanguage`, переключение на лету). Механизм взят у
[DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) (`ru/auto_language/`, MIT) и подключается сборкой `ru/build_auto.py`.
Сборка из канала `main` (`mgu-repo.json`) остаётся только русской.

## Выпуск версии

Тег `cluster_metrics@<x.y.z>` (например `cluster_metrics@0.9.31`) запускает GitHub Actions «Publish MGU Store Release»:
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

* Исходники — `snorkmitzumi-idrive-apps/` (копия `snorkmitzumi/idrive-apps` 3.1.2, лицензия PolyForm Noncommercial: только некоммерческое использование).
* Перевод — `ru/cockpit_translations.py`, наложение — `python3 ru/apply_cockpit.py` (`--check` проверяет).
  Добавляет слова в `kit/runtime/locales/ru.json`, убирает суффикс `-ru.1` у версии, ставит версию `x.y.(z*10 + RU_REV)` (3.1.2, `RU_REV = 1` → **3.1.21**).
* Сборка: `cd snorkmitzumi-idrive-apps && python3 kit/tools/build.py cockpit_combo --language ru --no-sdk`; тесты — `kit/tools/test_*.js`.
* Релиз: тег `cockpit_combo@3.1.21`. Строки только для журнала и технические идентификаторы остаются английскими.

## Версия

Строго `x.y.z`: `x.y.(z*10 + RU_REV)`. Cluster+ 0.9.3 с `RU_REV = 1` даёт **0.9.31**.
Правка только перевода — поднять `RU_REV` (0.9.31). Новая версия Cluster+ — поменять `UPSTREAM_VERSION`, `RU_REV = 0`.

## Обновление до новой версии Cluster+

1. Заменить `apps/cluster_metrics` и при необходимости `vendor/...` свежими файлами chyiz.
2. `python3 ru/apply_ru.py`  (если upstream изменил строки кода, скрипт скажет, какой фрагмент не найден)
3. `npm ci && npm test && npm run build` — пакет появится в `dist/`.

## Лицензия

GPL-3.0 (как у Cluster+). Автор Cluster+ — chyiz; набор — cauliflowermossgrape (MIT); русский перевод — shakhid.
