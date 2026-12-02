# Notice

«Поворотники на HUD» (`vr_hud_turn` 0.1.2 и сервис `vr-hud-turn` 0.2.3).

Автор оригинала: **asloocod** ([asloocod/bmw-mgu-apps-public](https://github.com/asloocod/bmw-mgu-apps-public),
коммит из `UPSTREAM_COMMIT`). Исходный код под MIT (`tools/vr-hud-turn/LICENSE.idrive7-apps`, `kit/LICENSE.idrive7-apps`:
MGU App Kit от cauliflowermossgrape и переводчика).

Изменения shakhid относительно оригинала (функцию «Влево / вправо» добавил shakhid):
- «Влево / вправо, px»: обе стрелки сдвигаются вместе (шейдер: параметр `u_cx`, правая стрелка зеркалит левую
  относительно центра пары);
- «Шире / уже, px» теперь задаёт расстояние между стрелками (10–340, больше значит шире) (старые сохранённые значения работают);
- «Выше / ниже» до +150.

Автору эти изменения не отправлены. Cluster renderer и Store — Robert Nisipeanu, как установлены.

Изменение kit: `kit/tools/build.py` получил режим `--no-sdk` (пакет без BMW oap-sdk), как в kit cauliflowermossgrape.

Английский интерфейс добавил shakhid: исходник `app.json` и сообщения приложения теперь английские, русский текст остаётся в словаре сборки (`ru/app_words.py`, `vr_hud_turn`) и выбирается по языку машины.
