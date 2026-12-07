# -*- coding: utf-8 -*-
"""Русские строки приложений, которых нет в общем словаре набора: подмешиваются только в их пакет (ru/build_auto.py).
Нельзя использовать заглавную «Ъ» (нет в кириллическом атласе шрифта)."""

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

VR_HUD_TURN_X = {
    'Turn signals on HUD x': 'Поворотники на HUD x',
    'Arrow that is not flashing': 'Не мигающая стрелка',
    'Brightness of the arrow that is not flashing, %': 'Яркость не мигающей стрелки, %',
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
    "Turn signal arrows on the head-up display. Move the arrows anywhere on the projection: left or right, higher or lower (own height for Sport), and closer together or further apart. The arrow that is not flashing stays on in gray or white while a turn signal or the hazard lights are on (or off). Choose the colour: green, white, yellow, orange or light blue; set the brightness and size. Log recording and sending it to a phone. Drawn by the vr-hud-turn-x service. Original author: asloocod. The Left / right function (shifting the pair of arrows) was added by shakhid. The interface is in English and Russian (follows the head unit's language).": "Стрелки поворотников на проекции. Стрелка, которая не мигает, остаётся включённой серой или белой, пока горит поворотник или аварийка (или выключена). Стрелки можно переместить в любое место проекции: влево или вправо, выше или ниже (для Sport своя высота), ближе или дальше друг от друга. Цвет на выбор: зелёный, белый, жёлтый, оранжевый или голубой; яркость и размер настраиваются. Запись лога и передача его на телефон. Рисует сервис vr-hud-turn-x. Автор оригинала: asloocod; функцию «Влево / вправо» (сдвиг пары стрелок) и серую / белую не мигающую стрелку добавил shakhid. Интерфейс на русском и английском (по языку головного устройства).",
}

APP_WORDS = {'ambient_config': AMBIENT_CONFIG, 'vr_hud_turn': VR_HUD_TURN, 'vr_hud_turn_x': VR_HUD_TURN_X}
