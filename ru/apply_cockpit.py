#!/usr/bin/env python3
"""Накладывает русский перевод на Cockpit (snorkmitzumi/idrive-apps: cockpit_combo — оригинал, cockpit_plus — доработка).

    python3 ru/apply_cockpit.py            # наложить (повторный запуск безопасен)
    python3 ru/apply_cockpit.py --check    # только проверить, что всё уже наложено

Что делает (идемпотентно):
  1. добавляет слова из ru/cockpit_translations.py в third_party/snorkmitzumi-idrive-apps/kit/runtime/locales/ru.json
     (уже существующие записи не перезаписываются, кроме перечисленных в OVERRIDE);
  2. проверяет, что в кириллическом атласе есть все буквы перевода;
  3. kit/tools/localize.py: версия пакета для ru без суффикса «-ru.1» (строго x.y.z);
  4. app.json: версия как у оригинала, описание;
  5. NOTICE: строка об авторстве перевода.
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
import cockpit_translations as T  # noqa: E402

SRC = ROOT / 'third_party' / 'snorkmitzumi-idrive-apps'
KIT = SRC / 'kit'
APPS_DIR = SRC / 'apps'
CHECK = '--check' in sys.argv
problems, changed = [], []

# Записи, которые у upstream переведены иначе, а здесь нужны в другом виде.
OVERRIDE = {'Stop', 'Left', 'Right', 'Max', 'Ambient', 'Units', 'Cost', 'Engine speed', 'GEAR · SHIFT AT', 'Short trim', 'Long trim'}


def read(p):
    return Path(p).read_text(encoding='utf-8')


def write(p, text):
    if not CHECK:
        Path(p).write_text(text, encoding='utf-8', newline='\n')


def apply_words():
    path = KIT / 'runtime' / 'locales' / 'ru.json'
    data = json.loads(read(path))
    new = T.words()
    add = {k: v for k, v in new.items() if k not in data or (k in OVERRIDE and data[k] != v)}
    if add:
        data.update(add)
        changed.append('ru.json: +%d' % len(add))
        write(path, json.dumps(data, ensure_ascii=False, indent=2) + '\n')
    return new


def check_font(words):
    atlas = json.loads(read(KIT / 'localization' / 'fonts' / 'cyrillic-ru.json'))
    glyphs = set()
    for size in atlas['sizes']:
        glyphs.update(int(k) for k in size['glyphs'])
    used = {ord(c) for v in words.values() for c in v}
    for a in T.APPS.values():
        used.update(ord(c) for c in a['description'] + a['title'])
    missing = sorted(c for c in used if c > 127 and c not in glyphs)
    if missing:
        problems.append('в атласе шрифта нет символов: ' + ' '.join(repr(chr(c)) for c in missing))


def patch(path, old, new, what):
    text = read(path)
    if new in text:
        return
    if old not in text or text.count(old) != 1:
        problems.append('%s: не найден фрагмент «%s»' % (Path(path).name, what))
        return
    changed.append('%s: %s' % (Path(path).name, what))
    write(path, text.replace(old, new))


def patch_localize():
    patch(KIT / 'tools' / 'localize.py',
          "    return version if language == 'en' else version + '-' + language.lower().replace('-', '.') + '.' + str(revisions.get(language, 1))",
          "    if language == 'ru':  # Магазин принимает только x.y.z; ревизия перевода уже внутри версии\n        return version\n"
          "    return version if language == 'en' else version + '-' + language.lower().replace('-', '.') + '.' + str(revisions.get(language, 1))",
          'версия пакета без суффикса для ru')


def patch_i18n():
    # единицы после числа: «3.1 l» -> «3.1 л», «42 km» -> «42 км» (ключи короче 4 символов в словарь-фразы не попадают)
    old = ".replace(/\\bAVG(?=\\s+[+-]?\\d)/g, 'СРЕД.').replace(/\\bACC\\b/g, 'РАЗГОН') :"
    new = (".replace(/\\bAVG(?=\\s+[+-]?\\d)/g, 'СРЕД.').replace(/\\bACC\\b/g, 'РАЗГОН')\n"
           "                .replace(/(\\d) l\\b(?!\\/)/g, '$1 л').replace(/(\\d) km\\b(?!\\/)/g, '$1 км').replace(/(\\d) mi\\b(?!\\/)/g, '$1 миль')\n"
           "                .replace(/(\\d) min\\b/g, '$1 мин').replace(/(\\d) h\\b/g, '$1 ч').replace(/\\btop(?=\\s+\\d)/g, 'макс.')\n"
           "                .replace(/(\\d) kW\\b/g, '$1 кВт').replace(/(\\d) bar\\b/g, '$1 бар')\n"
           "                .replace(/\\b(\\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\\b/g, (_, d, m) => d + ' ' + ({ Jan: 'янв', Feb: 'фев', Mar: 'мар', Apr: 'апр', May: 'мая', Jun: 'июн', Jul: 'июл', Aug: 'авг', Sep: 'сен', Oct: 'окт', Nov: 'ноя', Dec: 'дек' }[m])) :")
    patch(KIT / 'runtime' / 'i18n.js', old, new, 'единицы, время, месяцы, кВт, бар (ru)')


def patch_app_json():
    for app_id, a in T.APPS.items():
        app = APPS_DIR / app_id
        path = app / 'app.json'
        spec = json.loads(read(path))
        if spec.get('version') != a['version'] or spec.get('description') != a['description'] or spec.get('title') != a['title']:
            changed.append('%s/app.json: версия %s, название, описание' % (app_id, a['version']))
            spec['version'] = a['version']
            spec['title'] = a['title']
            spec['description'] = a['description']
            write(path, json.dumps(spec, ensure_ascii=False, indent=2) + '\n')
        notice = app / 'NOTICE'
        text = read(notice)
        if a['notice'] not in text:
            changed.append('%s/NOTICE: строка о переводе' % app_id)
            lines = text.split('\n')
            lines = [l for l in lines if not l.startswith('Русский перевод:') and not l.startswith('Cockpit +: русский перевод')]
            write(notice, lines[0] + '\n' + a['notice'] + '\n' + '\n'.join(lines[1:]))


def main():
    words = apply_words()
    check_font(words)
    patch_localize()
    patch_i18n()
    patch_app_json()
    for c in changed:
        print(('нужно: ' if CHECK else 'сделано: ') + c)
    for p in problems:
        print('ОШИБКА: ' + p)
    if problems or (CHECK and changed):
        sys.exit(1)
    print('ok')


main()
