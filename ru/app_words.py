# -*- coding: utf-8 -*-
"""Русские строки приложений, которых нет в общем словаре набора: подмешиваются только в их пакет (ru/build_auto.py).
Нельзя использовать заглавную «Ъ» (нет в кириллическом атласе шрифта)."""

HUD_SIGNALS = {
    'HUD signals': 'HUD-сигналы',
    'HUD signals settings': 'HUD signals: настройки',
    'Defaults': 'По умолчанию',
    'Turn signals': 'Поворотники', 'Blind spot': 'Слепая зона', 'Readouts': 'Показания',
    'Left turn signal': 'Левый поворотник', 'Right turn signal': 'Правый поворотник',
    'Arrow size': 'Размер стрелок', 'Distance between the arrows': 'Расстояние между стрелками',
    'Arrows: shift sideways': 'Стрелки: сдвиг вбок', 'Arrows: shift down': 'Стрелки: сдвиг вниз',
    'Arrow brightness': 'Яркость стрелок', 'Arrow colour': 'Цвет стрелок',
    'Green': 'Зелёный', 'Blue': 'Синий', 'White': 'Белый', 'Yellow': 'Жёлтый', 'Orange': 'Оранжевый',
    'Blind spot warning': 'Предупреждение о слепой зоне',
    'Blind spot: move apart': 'Слепая зона: раздвинуть', 'Blind spot: shift down': 'Слепая зона: сдвиг вниз',
    'Gear and range readouts': 'Передача и запас хода', 'Readouts layout': 'Расположение показаний',
    'Column': 'Колонкой', 'Row': 'Строкой', 'Range in miles': 'Запас хода в милях',
    'Readouts: shift sideways': 'Показания: сдвиг вбок', 'Readouts: shift down': 'Показания: сдвиг вниз',
    'Gear': 'Передача', 'Fuel range': 'Запас топлива', 'Electric range': 'Запас на электротяге',
    'Visible area': 'Видимая область',
    'Saved to the service.': 'Записано в службу.',
    'Positions apply at once;': 'Положение применяется сразу;',
    'size, colour, brightness and': 'размер, цвет, яркость и включение',
    'on / off apply after the': 'применятся после перезапуска',
    'service restarts.': 'службы.',
    'The HUD signals service is not installed.': 'Служба HUD signals не установлена.',
    'Install it from the Store': 'Установите её из Магазина',
    '(mlurker/bmw-idrive7-apps).': '(mlurker/bmw-idrive7-apps).',
    'Could not write the service files.': 'Не удалось записать файлы службы.',
    'The app has no access to the': 'У приложения нет доступа',
    'service folder.': 'к папке службы.',
    'Change a setting to see it here.': 'Измените настройку, чтобы увидеть здесь.',
}
# В Ambient config «Steering wheel» — с какой стороны руль (Слева / Справа); в общем словаре это подогрев руля.
AMBIENT_CONFIG = {'Steering wheel': 'Расположение руля'}

VR_HUD_TURN = {
    'Turn signals on HUD': 'Поворотники на HUD',
    'Show arrows': 'Показать стрелки',
    'Reset': 'Сбросить',
    'Start log recording': 'Начать запись лога',
    'Stop log recording': 'Остановить запись лога',
    'Send log to phone': 'Отдать лог на телефон',
    'Higher / lower, px': 'Выше / ниже, px',
    '0, as now': '0, как сейчас',
    'Higher / lower in Sport, px': 'Выше / ниже в Sport, px',
    'Left / right, px': 'Влево / вправо, px',
    'Wider / narrower, px': 'Шире / уже, px',
    'Size, %': 'Размер, %',
    '100, as now': '100, как сейчас',
    'Colour': 'Цвет',
    'Green, as now': 'Зелёный, как сейчас',
    'White': 'Белый',
    'Yellow': 'Жёлтый',
    'Orange': 'Оранжевый',
    'Light blue': 'Голубой',
    'Brightness, %': 'Яркость, %',
    "Turn signal arrows on the head-up display. Move the arrows anywhere on the projection: left or right, higher or lower (own height for Sport), and closer together or further apart. Choose the colour: green, white, yellow, orange or light blue; set the brightness and size. Log recording and sending it to a phone. Drawn by the vr-hud-turn service. Original author: asloocod. The Left / right function (shifting the pair of arrows) was added by shakhid. The interface is in English and Russian (follows the head unit's language).": "Стрелки поворотников на проекции. Стрелки можно переместить в любое место проекции: влево или вправо, выше или ниже (для Sport своя высота), ближе или дальше друг от друга. Цвет на выбор: зелёный, белый, жёлтый, оранжевый или голубой; яркость и размер настраиваются. Запись лога и передача его на телефон. Рисует сервис vr-hud-turn. Автор оригинала: asloocod. Функцию «Влево / вправо» (сдвиг пары стрелок) добавил shakhid.",
}

APP_WORDS = {'hud_signals': HUD_SIGNALS, 'ambient_config': AMBIENT_CONFIG, 'vr_hud_turn': VR_HUD_TURN}
