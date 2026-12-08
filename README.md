# idrive7-ru: iDrive 7 apps in English and Russian

*Русская версия ниже (Russian version below).*

An [MGU Store](https://github.com/robertnisipeanu/mgu-store) source with apps for the BMW iDrive 7 head unit (MGU). The apps switch language by themselves: **Russian when the head unit is set to Russian, English otherwise** (live, no restart).

## Auto Drive Mode (app 0.1.5)

My own app for plug-in hybrids (made for my BMW 530e): it **switches the drive mode by speed**, for example Hybrid when you are slow and Sport Individual when you drive faster.

* **Two modes of your choice**: low speed and high speed, from Hybrid, Hybrid Eco Pro, Hybrid Comfort, Electric, Electric Individual, Battery Control, Sport, Sport Individual and Sport Plus / XtraBoost (default: Hybrid and Sport Individual).
* **Separate speeds for switching up and down**: 1 km/h steps up to 40, then 5 km/h (down can also be 0, then the low mode comes back only when the car has stopped). Default 30 and 25 km/h; the gap keeps the mode from flipping back and forth around one speed.
* **Delay** 0, 0.5, 1, 1.5, 2, 3, 4 or 5 s: the speed has to hold that long before the mode changes.
* **Sets your mode when the car starts**, for example after a long stand: the low speed mode is applied as soon as the car is ready to drive.
* **Manual choice wins**: if you pick a mode that is not one of your two (for example XtraBoost), the app leaves it alone until you are back in one of the two modes, or until the next drive. Going back to your low or high mode starts the speed rule again at once (can be switched off).
* Works in the background from the start of the car, and only while the car is ready to drive: nothing is written when the car is off, nothing keeps it awake, and it writes no log of its own. The screen shows the current mode and the last switch.
* English and Russian interface (Russian when the head unit is Russian); the mode names are the car's own English ones in both.

## Turn signals on HUD (app 0.1.7 + service 0.2.6)

Turn signal arrows on the head-up display, flashing in time with the car; both arrows on hazard lights; Sport has its own height so the arrows stay clear of the rev counter. **You can move the arrows to any place on the projection and choose their colour: green, white, yellow, orange or light blue** (plus brightness and size). Original by [asloocod](https://github.com/asloocod/bmw-mgu-apps-public) (MIT); I added:

* **Left / right**: moves both arrows together (−250 to +250 px), so the pair can go to either side;
* **Wider / narrower**: sets the gap between the two arrows (10 to 340 px), so they can stand close together;
* **Higher / lower**: up to +150 px, enough to put the pair in the top corner of the HUD;
* **Gray / white arrow that is not flashing**: while a turn signal or the hazard lights are on, both arrows are shown, the flashing one in green over the other, which stays lit in gray (default) or white, or is switched off (setting **Idle arrow**, its brightness is set apart: **Idle arrow brightness**); with the signal off there are no arrows;
* an **English interface** (the original is Russian only), including the log page for your phone.

![Turn signals on HUD: both arrows shifted to the top right of the projection](docs/screenshots/hud_turn_signals.jpg)

The app (`vr_hud_turn`) installs the service (`vr-hud-turn`) with it; the service needs Cluster renderer 0.4.1 (`robertnisipeanu/idrive-apps`). Use "Show arrows" in the app to place the arrows: they light for 15 s when the car is parked.

## Cockpit Plus 1.5.1

Cockpit Plus is my modification of [Cockpit 3.1.7 by snorkmitzumi](https://github.com/snorkmitzumi/idrive-apps) for plug-in hybrids such as the 530e (id `cockpit_plus`, installs beside the original Cockpit). Everything else is as in Cockpit.

| | Cockpit | Cockpit Plus |
|---|---|---|
| Driving tab, 3rd column | xDrive (torque split, tyres) | Engine oil temperature and coolant temperature |
| Driving tab, 4th column | 48 V and 12 V batteries | On a hybrid: the high-voltage battery (charge, voltage, power, health, temperature) and the 12 V battery |
| xDrive | settings card, transfer case polled | removed, the transfer case is not polled |
| Trips tab | on | off by default (Settings → Tabs), nothing is written while it is off |
| Ambient light, driving modes | Sport Individual is in Sport | Sport Individual is in Adaptive (Sport: Sport, Sport+, XtraBoost; Hybrid: Hybrid, Hybrid Eco Pro, Hybrid Comfort; Electric: Electric, Electric Individual; Adaptive: Adaptive, Sport Individual); every mode still has its own Colour button |

Screenshots from the app's demo mode (not photos from the car):

| | |
|---|---|
| ![Cockpit Plus: Driving](docs/screenshots/cockpit_plus_driving_en.jpg) | ![Cockpit Plus: M View](docs/screenshots/cockpit_plus_mview_en.jpg) |

## Install

1. In MGU Store: **Settings → Add source**, enter `shakhid/idrive7-ru`, channel **Releases**.
2. Open the **Store** tab (or **Settings → Check now**), pick **Auto Drive Mode**, **Turn signals on HUD** or **Cockpit Plus**, **Install**.

Apps in this repository by other authors, with a Russian translation added (Cluster+, Cockpit, System Monitor, iDrive Monitor, Side View, Ambient config, Live Data, Redline, Engine Config): they are English when the head unit is not in Russian. Authors and licences are in the notices of each folder in `third_party/`. The Cockpit code is PolyForm Noncommercial 1.0.0 (noncommercial use only).

---

# idrive7-ru: русские версии

*English version above.*

Русские версии приложений для BMW iDrive 7 (MGU Store). Источник в Магазине: `shakhid/idrive7-ru`.

Два переделанных приложения (Cockpit Plus и «Поворотники на HUD») я переделал для себя, под свою BMW 530e, и выкладываю на английском и русском для всех, кому они пригодятся.

## Приложения

| Приложение | Версия | Основа |
|---|---|---|
| **Авто режим** — режим движения переключается по скорости (например Hybrid медленно, Sport Individual быстрее), мой собственный; выбор режимов и скоростей, задержка, режим при запуске машины | 0.1.5 | моё приложение |
| **Cluster+** — приборка и HUD в стиле Stock+ | 0.9.4 | [chyiz/idrive7-cluster-plus](https://github.com/chyiz/idrive7-cluster-plus) 0.9.4 |
| **Cockpit** — приборы, динамометр, сиденья, M View, поездки, подсветка (оригинал, русский перевод) | 3.1.7 | [snorkmitzumi/idrive-apps](https://github.com/snorkmitzumi/idrive-apps) 3.1.7 |
| **Cockpit Plus** — Cockpit, доработанный мной: на «Движении» температуры масла и ОЖ вместо xDrive, ВВ-батарея (высоковольтная) гибрида вместо 48 В | 1.5.1 | [snorkmitzumi/idrive-apps](https://github.com/snorkmitzumi/idrive-apps) 3.1.7 |
| **System Monitor** — что занимает память и процессор головного устройства | 1.0.9 | [hexlay/idrive7-system-monitor](https://github.com/hexlay/idrive7-system-monitor) 1.0.9 |
| **iDrive Monitor** — нагрузка процессора и памяти головного устройства и уведомление, когда ресурсов не хватает | 1.0.6 | [JustAnotherPU/mgu-apps](https://github.com/JustAnotherPU/mgu-apps) 1.0.6 |
| **Side View** — камера со стороны поворотника на приборке | 0.5.4 | [M850i-amn/idrive7-apps](https://github.com/M850i-amn/idrive7-apps) 0.5.4 |
| **Настройка подсветки** (Ambient config) — любой цвет подсветки салона, анимации, свой вид для каждого режима движения | 2.8.13 | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) 2.8.13 |
| **Живые данные** (Live Data) — живые данные блоков, бортовой компьютер, свои экраны, виджет | 1.2.16 | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) 1.2.16 |
| **Redline** — тахометр, индикаторы переключения, HUD | 2.1.16 | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) 2.1.16 |
| **Настройка двигателя** (Engine Config) — заслонка выхлопа, карты двигателя BM3 / MHD | 0.9.25 | [cauliflowermossgrape/idrive7-apps](https://github.com/cauliflowermossgrape/idrive7-apps) 0.9.25 |
| **Поворотники на HUD** — стрелки поворотников на проекции; я добавил сдвиг пары влево и вправо, расстояние между стрелками и серую или белую не мигающую стрелку | 0.1.7, сервис 0.2.6 | [asloocod/bmw-mgu-apps-public](https://github.com/asloocod/bmw-mgu-apps-public) (автор asloocod) 0.1.2, сервис 0.2.3, дальше мои изменения |

## Установка через MGU Store

1. В MGU Store: **Settings → Add source**, ввести `shakhid/idrive7-ru`, канал **Releases**.
2. Вкладка **Store** (или **Settings → Check now**), выбрать приложение, **Install**.
3. Нужные утилиты ставятся вместе с приложением: для Cluster+ и Side View это `cluster-render` (источник `robertnisipeanu/idrive-apps`), для Ambient config, Live Data, Redline, Engine Config, System Monitor и iDrive Monitor — `idrive7-renderd` и `mgu-inputgate` (источник `cauliflowermossgrape/idrive7-apps`, он должен быть добавлен в MGU Store). Не ставьте одно приложение из двух источников сразу.

Без интернета: `catalog.json` и `cluster_metrics.png` (релиз `catalog`) и нужный `<id>@<версия>.tgz` положить на USB в папку `mgu-repo/idrive7-ru/` и ставить из **MGU Store → USB**.

**Язык.** Пакеты двуязычные: русский интерфейс включается, когда язык головного устройства русский, иначе английский (на лету, без перезапуска). Механизм взят у [DarkMuse1/idrive7-apps-ru](https://github.com/DarkMuse1/idrive7-apps-ru) (MIT).

## Авто режим

Моё приложение для подзаряжаемого гибрида (сделал под свою BMW 530e): **переключает режим движения по скорости**, например Hybrid на малой скорости и Sport Individual на большой.

* **Два режима на выбор**: на низкой и на высокой скорости из списка Hybrid, Hybrid Eco Pro, Hybrid Comfort, Electric, Electric Individual, Battery Control, Sport, Sport Individual и Sport Plus / XtraBoost (по умолчанию Hybrid и Sport Individual).
* **Отдельные скорости переключения вверх и вниз**: шаг 1 км/ч до 40, дальше 5 км/ч (вниз можно поставить и 0, тогда низкий режим вернётся, только когда машина остановилась). По умолчанию 30 и 25 км/ч; разрыв не даёт режиму прыгать туда-сюда около одной скорости.
* **Задержка** 0, 0,5, 1, 1,5, 2, 3, 4 или 5 с: скорость должна продержаться столько, прежде чем режим сменится.
* **Ставит нужный режим при запуске машины**, например после долгого простоя: низкий режим включается, как только машина готова ехать.
* **Ручной выбор главнее**: если выбран режим не из твоей пары (например XtraBoost), программа его не трогает, пока ты не вернёшься в один из двух режимов, или до следующей поездки. Возврат в низкий или высокий режим сразу включает правило по скорости (можно выключить).
* Работает в фоне с запуска машины и только пока машина готова ехать: при выключенной машине ничего не пишет и не мешает ей засыпать, а собственного лога не ведёт. На экране видны текущий режим и последнее переключение.
* Интерфейс на английском и русском (русский, когда язык головного устройства русский); названия режимов везде английские, как в машине.

## Поворотники на HUD

Стрелки поворотников на проекции мигают в такт, при аварийке мигают обе. Автор оригинала — **asloocod** ([asloocod/bmw-mgu-apps-public](https://github.com/asloocod/bmw-mgu-apps-public), MIT). Это моя доработка, автору изменения не отправлялись.

* **Влево / вправо** (−250…+250 px): обе стрелки двигаются вместе (добавил я).
* **Шире / уже** (10…340 px): расстояние между стрелками, старые значения работают.
* **Выше / ниже** до +150: пару можно поставить в верхний угол HUD.
* **Неактивная стрелка** (добавил я): пока горит поворотник или аварийка, видны обе стрелки, мигающая зелёная поверх другой, которая горит серой (по умолчанию) или белой, или выключена; **Яркость неактивной стрелки** (100…10 %) задаётся отдельно. Когда поворотник выключен, стрелок нет.
* Цвет на выбор (зелёный, белый, жёлтый, оранжевый, голубой), яркость, размер, своя высота для Sport.
* **Английский интерфейс** (у автора только русский), в том числе страница лога на телефоне.

![Поворотники на HUD: обе стрелки сдвинуты в верхний правый угол проекции](docs/screenshots/hud_turn_signals.jpg)

Приложение тянет за собой сервис `vr-hud-turn` (нужен Cluster renderer 0.4.1). Версии мои: приложение 0.1.7, сервис 0.2.6 (у оригинала 0.1.2 и 0.2.3).

## Cockpit Plus

Моя доработка Cockpit snorkmitzumi (версия оригинала 3.1.7) для гибрида вроде 530e. Отдельное приложение, ставится рядом с обычным Cockpit. Остальное как в Cockpit.

| Вкладка «Движение» | Cockpit | Cockpit Plus |
|---|---|---|
| 3-я колонка | xDrive (распределение момента, шины) | Масло двигателя и температура ОЖ: значение, пик, шкала с зонами |
| 4-я колонка | батареи 48 В и 12 В | на гибриде: высоковольтная батарея (заряд, напряжение, мощность, состояние, температура) и 12 В |
| Настройки | есть xDrive card | xDrive не опрашивается |

* Подсветка по режимам: Sport Individual входит в группу Adaptive (в оригинале он в Sport): Sport, Sport Plus, XtraBoost; Hybrid, Hybrid Eco Pro, Hybrid Comfort; Electric, Electric Individual; Adaptive, Sport Individual.
* Вкладка «Поездки» по умолчанию выключена (Настройки → Вкладки): пока она выключена, файлы поездок не пишутся.

![Cockpit Plus: Движение](docs/screenshots/cockpit_plus_driving.jpg)

## Cluster+

Приборка и HUD в стиле Stock+ (оригинал — chyiz). Русский перевод: приборка, HUD, предупреждения, меню и настройки. Названия треков и дорог не переводятся, диагностика остаётся на английском. Нужна утилита `cluster-render` не ниже 0.4.0: Магазин ставит её вместе с приложением.

Скриншоты chyiz с русским текстом (правка картинок, не снимки из машины):

| | |
|---|---|
| ![Движение](docs/screenshots/cluster_plus_driving.jpg) | ![Предупреждения](docs/screenshots/cluster_plus_alerts.jpg) |
| ![Зарядка](docs/screenshots/cluster_plus_charging.jpg) | ![HUD: подсказки](docs/screenshots/cluster_plus_hud_guide.jpg) |
| ![HUD: навигация](docs/screenshots/cluster_plus_hud_navigation.jpg) | |

## Cockpit

Оригинал snorkmitzumi, русский перевод. Несколько программ в одной, по вкладкам: Движение (обороты, наддув, скорость, мощность, момент, xDrive, батареи), Динамика (динамометр, таймер разгона), Сиденья, M View (температуры, топливные коррекции, пропуски), Поездки, Батареи, Подсветка/Анимации/Режимы (из Ambient config). Подсветка работает с запуска машины, даже когда приложение закрыто. Если стоит и Ambient config, подсветкой управляет та программа, что запустилась первой. Лицензия Cockpit PolyForm Noncommercial: только некоммерческое использование.

| | |
|---|---|
| ![Движение](docs/screenshots/cockpit_ru_driving.jpg) | ![Подсветка](docs/screenshots/cockpit_ru_ambient.jpg) |

## System Monitor

Что занимает память и процессор головного устройства: обзор, нагрузка по ядрам, температура, все приложения с их памятью и приростом за 3 минуты (видна утечка). Автор оригинала — hexlay. Читает только `/proc` и `/sys`, ничего не меняет, работает пока открыто на экране.

| Обзор | Процессор |
|:---:|:---:|
| ![Обзор](docs/screenshots/sys_monitor_overview.jpg) | ![Процессор](docs/screenshots/sys_monitor_processor.jpg) |

## iDrive Monitor

Короткий монитор нагрузки: процессор, память, своп, частота графики. Если ресурсов не хватает, показывает уведомление (не чаще раза в 10 минут). Автор оригинала — JustAnotherPU. Пороги подобраны автором на X5 xDrive45e: на 530e могут быть неудачными.

| Ресурсов хватает | Не хватает ресурсов |
|:---:|:---:|
| ![Ресурсов хватает](docs/screenshots/jap_sysmon_quiet.jpg) | ![Не хватает ресурсов](docs/screenshots/jap_sysmon_short.jpg) |

## Side View

Камера со стороны включённого поворотника в центре приборки (без поворотника — передняя). Автор оригинала — M850i-amn. Нужны камеры 360° (Surround View), `cluster-render` не ниже 0.5.3 и `mgu-deploy`; утилита Side View camera (GPL-3.0-or-later) ставится вместе с приложением.

## Ambient config, Live Data, Redline, Engine Config

Авторы — cauliflowermossgrape (MIT), версии как у автора. Русский словарь в оригинале уже есть (перевод Ивана, GitHub Fieldistor); добавлены недостающие строки. Названия в Магазине русские: Настройка подсветки, Живые данные, Redline, Настройка двигателя.

* **Ambient config:** единственное отличие от оригинала, кроме перевода, — на гибридах Sport Individual входит в группу Adaptive и делит с ним цвет и анимацию (добавил я).
* Ambient config и Engine Config пишут в блоки автомобиля: пользуйтесь осознанно, как и с оригиналом.

## Для разработчика

Структура репозитория, сборка, перевод, тесты и выпуск версий — в [docs/MAINTAINING.md](docs/MAINTAINING.md).

## Авторы и кто что сделал

Это не оригинальные программы: здесь русские версии чужих приложений, часть из них доработана. Все права на оригиналы у их авторов.

| Что | Автор оригинала | Что сделал shakhid |
|---|---|---|
| Авто режим | моё приложение (MIT) | всё приложение; запрос смены режима и номера режимов взяты по Battery Control из eDrive ([cauliflowermossgrape](https://github.com/cauliflowermossgrape/idrive7-apps), MIT) |
| Cluster+ | [chyiz](https://github.com/chyiz/idrive7-cluster-plus) | русский перевод |
| Cockpit Plus | [snorkmitzumi](https://github.com/snorkmitzumi/idrive-apps) | доработка для гибридов (масло, ОЖ, высоковольтная батарея, Sport Individual с Adaptive) |
| Cockpit | [snorkmitzumi](https://github.com/snorkmitzumi/idrive-apps) (вкладки собраны из кода cauliflowermossgrape) | русский перевод |
| System Monitor | [hexlay](https://github.com/hexlay/idrive7-system-monitor) (GPL-3.0-or-later; набор kit — cauliflowermossgrape, MIT) | русский перевод |
| iDrive Monitor | [JustAnotherPU](https://github.com/JustAnotherPU/mgu-apps) (MIT) | русский перевод |
| Поворотники на HUD | [asloocod](https://github.com/asloocod/bmw-mgu-apps-public) (MIT) | сдвиг пары влево и вправо, расстояние между стрелками, серая или белая не мигающая стрелка, английский интерфейс |
| Side View и утилита Side View camera | [M850i-amn](https://github.com/M850i-amn/idrive7-apps) | русский перевод |
| Набор kit, Ambient config, Live Data, Redline, Engine Config | [cauliflowermossgrape](https://github.com/cauliflowermossgrape/idrive7-apps) (MIT) | русские версии (недостающие строки, двуязычная сборка); Ambient config: Sport Individual с Adaptive. Код оттуда же использован в Cockpit (M Vitals, Virtual Dyno, Drag Timer, подсветка), как указано у Cockpit |
| Автоматический выбор языка | [DarkMuse1](https://github.com/DarkMuse1/idrive7-apps-ru) (MIT) | подключён сборкой |
| Утилиты `cluster-render`, `mgu-deploy` | [robertnisipeanu](https://github.com/robertnisipeanu/idrive-apps) | не входят, нужны для работы |

## Лицензия

GPL-3.0 (как у Cluster+). Автор Cluster+ — chyiz; набор и приложения cauliflowermossgrape — Ambient config, Live Data, Redline, Engine Config (MIT); Cockpit — snorkmitzumi (PolyForm Noncommercial); System Monitor — hexlay (GPL-3.0-or-later); iDrive Monitor — JustAnotherPU (MIT); Side View — M850i-amn (MIT); русский перевод — shakhid. Подробнее — в разделе «Авторы» выше.
