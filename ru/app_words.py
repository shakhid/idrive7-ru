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

AUTO_DRIVE_MODE = {
    'Auto Drive Mode': 'Авто режим',
    'Enabled': 'Включено',
    'Low speed mode': 'Режим на низкой скорости',
    'High speed mode': 'Режим на высокой скорости',
    'Switch up at, km/h': 'Скорость вверх, км/ч',
    'Switch down at, km/h': 'Скорость вниз, км/ч',
    'Delay, s': 'Задержка, с',
    'Manual choice wins': 'Ручной выбор главнее',
    'Set mode at start': 'Ставить режим при старте',
    # the mode names stay the car's English ones (the kit's shared words would translate them)
    'Hybrid': 'Hybrid',
    'Hybrid Eco Pro': 'Hybrid Eco Pro',
    'Hybrid Comfort': 'Hybrid Comfort',
    'Electric': 'Electric',
    'Electric Individual': 'Electric Individual',
    'Battery Control': 'Battery Control',
    'Sport': 'Sport',
    'Sport Individual': 'Sport Individual',
    'Sport Plus / XtraBoost': 'Sport Plus / XtraBoost',
    "Switches the drive mode by speed. • Pick the low and high speed modes, for example Hybrid and Sport Individual. • Separate speeds for switching up and down, with a delay. • Sets your mode when the car starts. • A mode you pick yourself is left alone until you are back in one of the two.": "Переключает режим движения по скорости. • Выбор режимов для низкой и высокой скорости, например Hybrid и Sport Individual. • Отдельные скорости для переключения вверх и вниз, с задержкой. • Ставит нужный режим при запуске машины. • Режим, выбранный вручную, не трогает, пока ты не вернёшься в один из двух.",
}

SIGNAL_FINDER = {
    'Signal Finder Test': 'Signal Finder Test',
    'Next page': 'Следующая страница',
    'Switch': 'Переключить',
    'Command': 'Команда',
    'Target': 'Цель',
    'driver': 'водитель',
    'all windows': 'все окна',
    'Send': 'Отправить',
    "A test program for the developer. Looks through the car's signal list for windows, sunroof and closing and shows what it finds, a page at a time, and the windows live: their movement and positions when you press a window switch. Reads only, except the Send button: it sends one window command, a number you pick, to the driver's window or all windows. • Open the app. • Press a window switch and read the values.": "Тестовая программа для разработчика. Ищет в списке сигналов машины окна, люк и закрытие и показывает найденное по страницам, а также окна вживую: их движение и положение, когда нажимаешь кнопку окна. Только чтение, кроме кнопки «Отправить»: она шлёт окну водителя или всем окнам одну команду, число которое ты выбираешь. • Открой приложение. • Нажми кнопку окна и смотри значения.",
}

APP_WORDS = {'ambient_config': AMBIENT_CONFIG, 'vr_hud_turn': VR_HUD_TURN, 'auto_drive_mode': AUTO_DRIVE_MODE, 'signal_finder': SIGNAL_FINDER}
