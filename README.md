# idrive7-ru

Русские версии приложений для BMW iDrive 7 (MGU Store). Источник в Магазине: `shakhid/idrive7-ru`.

## Приложения

| Приложение | Версия | Основа |
|---|---|---|
| **Cluster+** — приборка и HUD в стиле Stock+ | 0.9.30 | [chyiz/idrive7-cluster-plus](https://github.com/chyiz/idrive7-cluster-plus) 0.9.3 |

> Не проверялось в машине. Тестировалось только автотестами (27 тестов chyiz проходят) и на измерении ширины русских подписей.

## Как устроен перевод

* Перевод лежит в `ru/translations.py` (словарь EN → RU, единицы, версия).
* `ru/apply_ru.py` накладывает его на исходники. Повторный запуск безопасен; `--check` только проверяет.
  Скрипт добавляет слова в `kit/runtime/locales/ru.json`, кладёт кириллический атлас в `kit/runtime/fonts/cyrillic.json`,
  правит версию, описание и ссылку в `app.json`, ставит сборку `--language ru` в `mgu-repo.json` и правит ожидания автотестов.
* Перевод: приборка, HUD, предупреждения, меню и настройки; единицы км, км/ч, кВт, кВт·ч/100км, л/100км, об/мин, бар.
  Диагностика («Live Telemetry & Diagnostics») оставлена на английском. Названия треков, исполнители и названия дорог не переводятся.
* Набор `vendor/cauliflowermossgrape-idrive7-apps` — форк chyiz (коммит 83977e4) без `docs/third_party` и лишних программ.
  `node_modules/jpeg-js` закоммичен: он нужен при сборке на головном устройстве.

## Версия

Строго `x.y.z`: `x.y.(z*10 + RU_REV)`. Cluster+ 0.9.3 с `RU_REV = 0` даёт **0.9.30**.
Правка только перевода — поднять `RU_REV` (0.9.31). Новая версия Cluster+ — поменять `UPSTREAM_VERSION`, `RU_REV = 0`.

## Обновление до новой версии Cluster+

1. Заменить `apps/cluster_metrics` и при необходимости `vendor/...` свежими файлами chyiz.
2. `python3 ru/apply_ru.py`  (если upstream изменил строки кода, скрипт скажет, какой фрагмент не найден)
3. `npm ci && npm test && npm run build` — пакет появится в `dist/`.

## Лицензия

GPL-3.0 (как у Cluster+). Автор Cluster+ — chyiz; набор — cauliflowermossgrape (MIT); русский перевод — shakhid.
