"""Русский перевод Cluster+ (chyiz/idrive7-cluster-plus) для MGU Store.

Файл содержит только данные. Накладывает их ru/apply_ru.py.

Диагностика (экран «Live Telemetry & Diagnostics» и его строки) намеренно оставлена
на английском: ключи для неё сюда не добавляются, а строки DIAG_* выводятся буквально.
"""

# Версия такая же, как у оригинала (x.y.z).
# UPSTREAM_VERSION — версия Cluster+ от chyiz, на которую наложен перевод.
# Новая версия Cluster+ 0.9.4 -> поменять UPSTREAM_VERSION и сбросить RU_REV в 0 (получится 0.9.40).
# Правка только перевода при той же версии Cluster+ -> RU_REV += 1 (0.9.30 -> 0.9.31).
UPSTREAM_VERSION = '0.9.4'
RU_REV = 1

DESCRIPTION = (
    'Приборка и HUD в стиле Stock+ для BMW iDrive 7: расход и мощность, текущая передача, '
    'температуры салона и силовой установки, заряд ВВ батареи, шкалы гидравлического тормоза '
    'и зарядки, виджеты «Медиа / Поездка / TPMS / Зарядка» и навигация на HUD. '
    'Русская версия: github.com/shakhid/idrive7-ru'
)

REPO_TITLE = 'GitHub Repository'
REPO_LINK = 'github.com/shakhid/idrive7-ru'
NOTICE_LINE = 'Русский перевод и сборка: shakhid (https://github.com/shakhid/idrive7-ru). Исходный Cluster+: chyiz.'

# --- Меню и настройки (ключ = точная английская строка из app.json) -------------------------
MENU = {
    'HUD road & hazard alerts': 'HUD: дорожные предупреждения',
    'Show road alerts & yield for BMW warnings': 'Показывать дорожные предупреждения, уступать предупреждениям BMW',
    'Yield HUD to BMW for all road alerts': 'Уступать HUD BMW при любых дорожных предупреждениях',
    'Off (collision warnings still yield)': 'Выкл. (предупреждения о столкновении по-прежнему уступают)',
    'Cluster+ Status': 'Состояние Cluster+',
    'General': 'Общие',
    'Cluster': 'Приборка',
    'Preview smart alerts...': 'Просмотр умных предупреждений...',
    'Smart Alert Previews': 'Просмотр предупреждений',
    'Active Alert Preview': 'Активный просмотр',
    'TPMS Low Pressure (Amber)': 'TPMS: низкое давление (жёлтое)',
    'TPMS Critical Flat (Red)': 'TPMS: шина спущена (красное)',
    'TPMS Hot Tire (Amber)': 'TPMS: шина перегрета (жёлтое)',
    'Gearbox Hot (Amber)': 'Коробка перегрета (жёлтое)',
    'Gearbox Critical (Red)': 'Коробка: критично (красное)',
    '12V Battery Low % (Amber)': 'АКБ 12 В: низкий заряд (жёлтое)',
    '12V Battery Critical V (Red)': 'АКБ 12 В: критичное напряжение (красное)',
    'Clear Active Preview': 'Сбросить просмотр',
    'Right widget: Charging finish time (auto)': 'Правый виджет: время окончания зарядки (авто)',

    'Enable Cluster+': 'Включить Cluster+',
    'Display target': 'Где показывать',
    'Cluster + HUD': 'Приборка + HUD',
    'Cluster only': 'Только приборка',
    'HUD only': 'Только HUD',
    'Cluster display mode': 'Режим приборки',
    'Full Cluster (all overlays + right widgets)': 'Вся приборка (все наложения + правые виджеты)',
    'Center Map Area Only (keeps stock BC widgets)': 'Только область карты (штатные виджеты BC)',
    'Right widget: Media playback': 'Правый виджет: воспроизведение',
    'Right widget: Trip & powertrain': 'Правый виджет: поездка и силовая установка',
    'Right widget: Tire pressure & alerts': 'Правый виджет: давление в шинах и предупреждения',

    'HUD during navigation': 'HUD при навигации',
    'Draw HUD nav + yield for intersection mini-map': 'Навигация на HUD, уступать мини-карте перекрёстка',
    'Always draw HUD nav + metrics (never yield)': 'Всегда навигация и показания на HUD (не уступать)',
    'Draw HUD nav + yield during lane / mini-map': 'Навигация на HUD, уступать полосам / мини-карте',
    'Hide HUD metrics during entire active route': 'Скрывать показания HUD на всём маршруте',
    'Lead-car headway (HUD)': 'Дистанция до машины впереди (HUD)',
    'Time + distance + closing speed': 'Время + расстояние + скорость сближения',
    'Time + distance only': 'Только время + расстояние',
    'HUD Line 1 (top)': 'Строка HUD 1 (верх)',
    'HUD Line 2 (middle)': 'Строка HUD 2 (середина)',
    'HUD Line 3 (bottom)': 'Строка HUD 3 (низ)',
    'Efficiency + Gear': 'Расход + передача',
    'Efficiency (mi/kWh or MPG)': 'Расход (кВт·ч/100км или л/100км)',
    'Power / Boost + Gear': 'Мощность / наддув + передача',
    'Current gear (D1-D8)': 'Текущая передача (D1-D8)',
    'HV Battery %': 'Заряд ВВ батареи, %',
    '12V Battery %': 'Заряд АКБ 12 В, %',
    'Lead-car headway': 'Дистанция до машины впереди',
    'Oil + Coolant temp': 'Темп. масла + ОЖ',
    'Power / RPM & Boost': 'Мощность / обороты и наддув',
    'HV Battery % + Oil temp': 'Заряд ВВ батареи + темп. масла',
    'Friction brake bar': 'Шкала фрикционного тормоза',

    'Cabin temperature (left of ambient)': 'Температура в салоне (слева от наружной)',
    'HV battery % on gauge (PHEV)': 'Заряд ВВ батареи на шкале (PHEV)',
    'Bottom-right indicator': 'Нижний правый индикатор',
    'Auto (12V % / 12V V / IAT)': 'Авто (12 В % / 12 В / впуск)',
    '12V battery %': 'АКБ 12 В, %',
    'HV battery temp': 'Темп. ВВ батареи',
    'Gearbox oil temp': 'Темп. масла коробки',
    '12V battery voltage': 'Напряжение АКБ 12 В',
    'Intake air temp': 'Темп. воздуха на впуске',
    'HV battery % (bottom corner)': 'Заряд ВВ батареи, % (нижний угол)',
    'Bottom-left temperatures': 'Нижние левые температуры',
    'Oil + Coolant': 'Масло + ОЖ',
    'Oil + Gearbox oil': 'Масло + масло коробки',
    'Below speed Line 1 (top)': 'Под скоростью, строка 1 (верх)',
    'Efficiency / Charging kW': 'Расход / мощность зарядки, кВт',
    'Below speed Line 2 (bottom)': 'Под скоростью, строка 2 (низ)',
    'Current gear (1-8 in D)': 'Текущая передача (1-8 в D)',
    'Next to D (bottom bar)': 'Рядом с D (нижняя панель)',
    'Below speed': 'Под скоростью',
    'Friction brake indicator': 'Индикатор фрикционного тормоза',
    'Segments + bar / g': 'Сегменты + бар / g',
    'Segments only': 'Только сегменты',
    'Engine battery-charge bar (PHEV)': 'Шкала зарядки батареи от ДВС (PHEV)',
    'Smart anomaly alerts (TPMS / 12V / Gearbox)': 'Умные предупреждения (TPMS / 12 В / коробка)',

    'Units system': 'Система единиц',
    'Auto (follow car)': 'Авто (как в машине)',
    'US (mph, MPG, mi/kWh, degF, psi)': 'США (mph, MPG, mi/kWh, °F, psi)',
    'Metric (km/h, L/100km, kWh/100km, degC, bar)': 'Метрическая (км/ч, л/100км, кВт·ч/100км, °C, бар)',
    'UK (mph, MPG UK, mi/kWh, degC, psi)': 'Великобритания (mph, MPG UK, mi/kWh, °C, psi)',
    'Temperature unit': 'Единица температуры',
    'Auto': 'Авто',
    'Fahrenheit': 'Фаренгейт',
    'Celsius': 'Цельсий',
    'Electric efficiency unit': 'Единица расхода (электро)',
    'mi/kWh': 'ми/кВт·ч',
    'kWh/100km': 'кВт·ч/100км',
    'Wh/mi': 'Вт·ч/ми',
    'MPG (US)': 'MPG (США)',
    'MPG (UK)': 'MPG (Великобритания)',
    'Fuel efficiency unit': 'Единица расхода (топливо)',
    'L/100km': 'л/100км',
    'km/L': 'км/л',
    'Boost & pressure unit': 'Единица давления и наддува',
    'bar': 'бар',
    'Vehicle type': 'Тип автомобиля',
    'Auto (detect PHEV / ICE)': 'Авто (PHEV / ДВС)',
    'Plug-in Hybrid (530e / 330e / 45e)': 'Плагин-гибрид (530e / 330e / 45e)',
    'Petrol / Diesel (ICE)': 'Бензин / дизель (ДВС)',
    'Warm oil threshold': 'Порог прогретого масла',
    'HUD horizontal offset': 'Смещение HUD по горизонтали',
    'HUD vertical offset': 'Смещение HUD по вертикали',
    'Cluster readout X offset': 'Смещение показаний приборки по X',
    'Cluster readout Y offset': 'Смещение показаний приборки по Y',
    'Demo data': 'Демо-данные',
    'Auto (when off car)': 'Авто (вне машины)',
    'Demo PHEV (530e)': 'Демо PHEV (530e)',
    'Demo PHEV Charging': 'Демо PHEV: зарядка',
    'Demo ICE (B48 / B58)': 'Демо ДВС (B48 / B58)',
}

# --- Подписи на приборке и HUD (рисуются через t(), ширина ограничена — держим короткими) ---
OVERLAY = {
    'CABIN': 'САЛОН',
    'SOC': 'ЗАР',
    'EV RANGE': 'ЗАПАС ХОДА',
    'EFFICIENCY': 'РАСХОД',
    'FUEL RANGE': 'ЗАПАС ТОПЛ.',
    'TRIP DIST': 'ПОЕЗДКА',
    'GEARBOX': 'КОРОБКА',
    'HV BATT': 'ВВ БАТ.',
    'INTAKE': 'ВПУСК',
    'ENGINE OIL': 'МАСЛО ДВС',
    'COOLANT': 'ОЖ',
    'OIL': 'МАСЛО',
    'GBX': 'КПП',
    'No Media Playing': 'Ничего не играет',
    'Press BC for Trip Info': 'BC: данные поездки',
    'Press BC to dismiss': 'BC: закрыть',
    'Updates once rolling': 'Обновится при движении',
    'TRIP & POWERTRAIN': 'ПОЕЗДКА И СИЛОВАЯ УСТАНОВКА',
    'TIRE PRESSURE & TEMP': 'ДАВЛЕНИЕ И ТЕМП. ШИН',
    'PAUSED': 'ПАУЗА',
    'LIVE AUDIO': 'АУДИО',
    'CHARGING': 'ЗАРЯДКА',
    'CHARGING  -  LOCKED': 'ЗАРЯДКА  -  ЗАБЛОКИРОВАНО',
    'CHARGING  -  PRECOND': 'ЗАРЯДКА  -  ПРЕДПОДГОТОВКА',
    'EST. FINISH': 'ОКОНЧАНИЕ',
    'HV PACK': 'ВВ БАТАРЕЯ',
    'BATT TEMP': 'ТЕМП. БАТ.',
    '12V CHARGE': 'АКБ 12 В',
    '12V VOLTS': 'АКБ 12 В',
    '12V AUX': 'АКБ 12 В',
    'Plugged in': 'Подключено',
    'remaining': 'осталось',
    'VEHICLE ALERT': 'ПРЕДУПРЕЖДЕНИЕ',
}

# --- Умные предупреждения (TPMS / коробка / АКБ 12 В) ---------------------------------------
ALERTS = {
    'TIRE FLAT - CRITICAL': 'ШИНА СПУЩЕНА - КРИТИЧНО',
    'TIRE PRESSURE LOW': 'НИЗКОЕ ДАВЛЕНИЕ В ШИНЕ',
    'TIRE TEMP HIGH': 'ШИНА ПЕРЕГРЕТА',
    'TIRE TEMP CRITICAL': 'КРИТИЧЕСКАЯ ТЕМП. ШИНЫ',
    'GEARBOX OIL HOT': 'МАСЛО КОРОБКИ ГОРЯЧЕЕ',
    'GEARBOX TEMP CRITICAL': 'КРИТИЧЕСКАЯ ТЕМП. КОРОБКИ',
    '12V BATTERY LOW': 'АКБ 12 В РАЗРЯЖЕНА',
    '12V BATTERY CRITICAL': 'АКБ 12 В: КРИТИЧНО',
    '12V VOLTAGE CRITICAL': 'НАПРЯЖЕНИЕ 12 В КРИТИЧНО',
    'Tire Pressure Critical': 'Шина спущена',
    'Tire Pressure Low': 'Низкое давление в шине',
    'Tire Temp Critical': 'Шина критично горячая',
    'Tire Temp High': 'Шина перегрета',
    'Gearbox Critical': 'Коробка: критично',
    'Gearbox Hot': 'Коробка перегрета',
    '12V Battery Critical': 'АКБ 12 В: критично',
    '12V Battery Low': 'АКБ 12 В разряжена',
    'Front Left': 'Переднее левое',
    'Front Right': 'Переднее правое',
    'Rear Left': 'Заднее левое',
    'Rear Right': 'Заднее правое',
    'Target': 'Норма',
    'Limit': 'Предел',
    'Transmission oil >': 'Масло КПП >',
    '12V Aux State of Charge <': 'Заряд АКБ 12 В <',
    '12V Aux Voltage <': 'Напряжение АКБ 12 В <',
    'Stop safely & inspect tire': 'Остановитесь и осмотрите шину',
    'Inflate tire when safe': 'Подкачайте шину при возможности',
    'Reduce speed & let tire cool': 'Снизьте скорость, дайте шине остыть',
    'Pull over safely & cool down': 'Остановитесь и дайте коробке остыть',
    'Reduce load & allow cooling': 'Снизьте нагрузку, дайте остыть',
    'Drive or charge to replenish 12V': 'Поездка или зарядка восполнят АКБ 12 В',
    'Check charging system / battery': 'Проверьте систему зарядки / АКБ',
}

# --- Строки состояния на главной вкладке (динамические, ASCII-версия в main.js) ---------------
STATUS = {
    'Metrics Active': 'Показания активны',
    'Metrics Paused': 'Показания на паузе',
    'Waiting for cluster-render': 'Ожидание cluster-render',
    'Action Needed: Revert cluster-render.local.conf': 'Нужно действие: верните cluster-render.local.conf',
    'Showing:': 'Показано:',
    'Dismissed via BC:': 'Закрыто кнопкой BC:',
    'No Alert Preview Active': 'Просмотр предупреждений не активен',
    'Tap any alert below to auto-switch Right Widget & HUD for 30s':
        'Нажмите любое предупреждение ниже: правый виджет и HUD переключатся на 30 с',
    'Preview active': 'Просмотр активен',
    'tap any alert to re-trigger': 'нажмите любое предупреждение, чтобы показать снова',
    'Enabled': 'Включено',
    'Paused': 'Пауза',
    'Units:': 'Единицы:',
    'Widgets:': 'Виджеты:',
    'Headway:': 'Дистанция:',
    'Full Panel': 'Вся приборка',
    'HUD yielded': 'HUD уступил',
    'HUD over Waze': 'HUD поверх Waze',
    'HUD + Nav': 'HUD + навигация',
    'Charging (auto)': 'Зарядка (авто)',
}

# Единицы внутри составных строк («12.4 kW», «1850 RPM», «OIL 172°F»): словарь работает только по
# целой строке и по фразам от 4 символов, поэтому короткие токены заменяет проход в kit/runtime/i18n.js.
# (шаблон JS-регулярки, замена). Порядок важен.
UNIT_RULES = [
    (r'(\d+)h (\d+)m\b', '$1ч $2мин'),
    (r'\bkWh\/100km\b', 'кВт·ч/100км'),
    (r'\bL\/100km\b', 'л/100км'),
    (r'\bkm\/L\b', 'км/л'),
    (r'\bkm\/h\b', 'км/ч'),
    (r'\bkWh\b', 'кВт·ч'),
    (r'\bkW\b', 'кВт'),
    (r'(\d\s?)km\b', '$1км'),
    (r'(\d\s?)bar\b', '$1бар'),
    (r'\bBAR\b', 'БАР'),
    (r'\bRPM\b', 'ОБ/МИН'),
    (r'(\d\s?)V\b', '$1В'),
    (r'\b12V\b', '12 В'),
    (r'\bSOC\b', 'ЗАР'),
    (r'\bOIL(?=\s+-?\d)', 'МАСЛО'),
    (r'\bCL(?=\s+-?\d)', 'ОЖ'),
    (r'\bGBX(?=\s+-?\d)', 'КПП'),
    (r'\bICE Chg\b', 'ДВС ЗАР'),
    (r'\bCHG(?=\s*\+)', 'ЗАР'),
]

# Единицы, которые рисуются отдельной строкой (целиком).
UNITS_WHOLE = {
    'kW': 'кВт',
    'kWh': 'кВт·ч',
    'km/h': 'км/ч',
    'km': 'км',
    'm': 'м',
    'RPM': 'ОБ/МИН',
    'BAT': 'АКБ',
    'IAT': 'ВОЗД',
    'CHG +': 'ЗАР +',
}


# Значения-числа в списках выбора: «65 degC», «-12 px».
NUMBERS = {}
for _t in (65, 70, 75, 80, 85):
    NUMBERS['%d degC' % _t] = '%d °C' % _t
for _v in sorted(set(range(-12, 13, 4)) | set(range(-40, 41, 10))):
    NUMBERS['%d px' % _v] = '%d пикс.' % _v


def words():
    """Все пары EN -> RU, которые попадают в kit/runtime/locales/ru.json."""
    out = dict(NUMBERS)
    for part in (MENU, OVERLAY, ALERTS, STATUS, UNITS_WHOLE):
        out.update(part)
    return out


def ru_version():
    return UPSTREAM_VERSION  # версия как у оригинала
