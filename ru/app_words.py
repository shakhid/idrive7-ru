# -*- coding: utf-8 -*-
"""Русские строки приложений, которых нет в общем словаре набора: подмешиваются только в их пакет (ru/build_auto.py).
Нельзя использовать заглавную «Ъ» (нет в кириллическом атласе шрифта)."""

AMBIENT_CONFIG = {'Steering wheel': 'Расположение руля'}

VR_HUD_TURN = {
    'Turn signals on HUD': 'Поворотники на HUD',
    'Idle arrow': 'Неактивная стрелка',
    'Idle arrow brightness, %': 'Яркость неактивной стрелки, %',
    'Gray': 'Серая',
    'Off': 'Выключена',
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
    "Turn signal arrows on the head-up display. • Move the arrows anywhere on the projection, with its own height for Sport. • Colour, size, and separate brightness for the flashing and the idle arrow. • Log recording and sending it to a phone.": "Стрелки поворотников на проекции. • Стрелки можно переместить в любое место проекции, для Sport своя высота. • Цвет, размер, отдельная яркость мигающей и неактивной стрелки. • Запись лога и передача его на телефон.",
}

APP_WORDS = {'ambient_config': AMBIENT_CONFIG, 'vr_hud_turn': VR_HUD_TURN}
