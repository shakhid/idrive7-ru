# Для разработчика: сборка, перевод, выпуск

## Выпуск версии

Тег `cluster_metrics@<x.y.z>` (например `cluster_metrics@0.9.3`) запускает GitHub Actions «Publish MGU Store Release»:
собирает пакет без `oap-sdk`, публикует его в релиз с тем же именем и обновляет общий релиз `catalog`.
Версия в теге должна совпадать с версией в `app.json`. Локально: `node release/build_catalog.js` (результат в `out/`).

## Структура репозитория

```
apps/cluster_metrics/   исходники Cluster+ (русская версия chyiz)
third_party/            копии оригиналов авторов (с их kit и лицензиями), из них собираются остальные приложения
  cauliflowermossgrape-idrive7-apps/   общий kit для Cluster+
  snorkmitzumi-idrive-apps/            Cockpit
  hexlay-idrive7-system-monitor/       System Monitor
  justanotherpu-mgu-apps/              iDrive Monitor
  m850i-amn-idrive7-apps/              Side View и amn-sideview-cam
  cauliflowermossgrape-apps/           Ambient config, Fault Scanner, eDrive, Live Data, Redline, Engine Config
  asloocod-mgu-apps/                   Поворотники на HUD (vr_hud_turn и сервис vr-hud-turn)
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

## Версия

Версия Cluster+ совпадает с оригиналом (**0.9.3**), Cockpit — **3.1.7** (как у оригинала). При новой версии оригинала меняется `UPSTREAM_VERSION`.

## Обновление до новой версии Cluster+

1. Заменить `apps/cluster_metrics` и при необходимости `third_party/cauliflowermossgrape-idrive7-apps` свежими файлами chyiz.
2. `python3 ru/apply_ru.py`  (если upstream изменил строки кода, скрипт скажет, какой фрагмент не найден)
3. `npm ci && npm test && npm run build` — пакет появится в `dist/`.

## Ambient config: Sport Individual вместе с Adaptive

Эта правка обязательна для каждой версии: она лежит в `ru/apply_cmg.py` и накладывается после копирования оригинала. Если оригинал изменил строки, `apply_cmg.py --check` в CI упадёт и скажет, какой фрагмент не найден; тогда правку нужно перенести заново. Тест — `test/ambient_sport_individual_test.js`. Версия приложения всегда как у оригинала.
