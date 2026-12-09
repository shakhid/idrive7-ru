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

REGEN_PROBE = {
    'Regen Probe': 'Regen Probe',
    'Next page': 'Следующая страница',
    'Previous page': 'Предыдущая страница',
    'Switch': 'Переключить',
    'Size': 'Размер',
    'Auto': 'Авто',
    "A test program for the developer. Looks through the car's signal list for recuperation, coasting (sailing) and drive-mode signals and shows which of them can only be read and which can be set, what the catalog says about the settable ones, and the few such values the car reports live. The QR page puts the whole report into a few QR codes: press Auto and film the screen for one round (or photograph each code). It reads; the only thing it ever sends is one test value of the driving-strategy (sailing) or recuperation-level setting, and only when you press Send on the Test write page. • Open the app. • Press Auto and film the screen for one round.": 'Тестовая программа для разработчика. Ищет в списке сигналов машины рекуперацию, парусение (накат) и режимы движения и показывает, какие из них можно только читать, а какие — задавать, что о задаваемых полях говорит каталог, а также несколько таких значений вживую. Страница QR складывает весь отчёт в несколько QR-кодов: нажми «Авто» и сними экран на видео за один круг (или сфотографируй каждый код). Программа читает; единственное, что она отправляет, — одно пробное значение настройки стратегии движения (накат) или уровня рекуперации, и только когда ты нажмёшь «Отправить» на странице «Тест записи». • Открой приложение. • Нажми «Авто» и сними экран на видео за один круг.',
    'Send': 'Отправить',
    'Next picks the value, Send sends it (the rest: "no change").': 'Далее выбирает значение, «Отправить» отправляет (остальное: «без изменений»).',
    'Recuperation: level 1': 'Рекуперация: уровень 1', 'Recuperation: level 2': 'Рекуперация: уровень 2', 'Recuperation: level 3': 'Рекуперация: уровень 3', 'Recuperation: automatic': 'Рекуперация: авто',
    'Writable': 'Записываемые', 'Fields': 'Поля', 'Interfaces': 'Интерфейсы', 'Details': 'Детали', 'Live values': 'Живые значения', 'Services': 'Службы', 'QR codes': 'QR-коды', 'Test write': 'Тест записи',
    'Page': 'Страница',
    'Easiest: press Auto and film the screen': 'Проще всего: нажми «Авто» и сними экран',
    'for one round (every page, 3 s each).': 'на один круг (каждая страница 3 с).',
    'Or photograph every page.': 'Или сфотографируй каждую страницу.',
    'Size: large is the easiest to scan,': 'Размер: большой читается проще всего,',
    'small holds the most text per code.': 'маленький вмещает больше текста в код.',
    'Pick a value, then press Send. Nothing is sent before that.': 'Выбери значение и нажми «Отправить». До этого ничего не отправляется.',
    'Sailing: allowed': 'Накат: разрешён', 'Sailing: not allowed': 'Накат: запрещён', 'Eco Pro sailing: on': 'Накат Eco Pro: вкл', 'Eco Pro sailing: off': 'Накат Eco Pro: выкл',
}

APP_WORDS = {'ambient_config': AMBIENT_CONFIG, 'vr_hud_turn': VR_HUD_TURN, 'auto_drive_mode': AUTO_DRIVE_MODE, 'regen_probe': REGEN_PROBE}
