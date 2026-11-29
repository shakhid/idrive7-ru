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

APP_WORDS = {'hud_signals': HUD_SIGNALS, 'ambient_config': AMBIENT_CONFIG}
