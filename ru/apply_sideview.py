#!/usr/bin/env python3
"""Накладывает русский перевод на Side View (M850i-amn/idrive7-apps, apps/amn_sideview).

    python3 ru/apply_sideview.py            # наложить (повторный запуск безопасен)
    python3 ru/apply_sideview.py --check    # только проверить, что всё уже наложено

У Side View свой (старый) набор kit без русского: словаря, кириллического шрифта и выбора языка.
Скрипт (идемпотентно):
  1. kit/runtime/locales/ru.json = общий словарь из third_party/cauliflowermossgrape (kit) + слова Side View;
  2. кириллический атлас в kit/runtime/fonts/cyrillic.json и kit/localization/fonts/cyrillic-ru.json,
     проверка, что в нём есть все буквы перевода;
  3. kit/runtime/fonts.js: текст с кириллицей рисуется шрифтом «cyrillic»;
  4. kit/runtime/i18n.js: как в наборе cauliflowermossgrape (единицы ru, метка «как есть», plural);
  5. kit/tools/localize.py: версия пакета ru без суффикса (строго x.y.z);
  6. app.json: описание; NOTICE: строка о переводе.
Версия русской сборки совпадает с версией оригинала.
"""
import json
import shutil
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
import sideview_translations as T  # noqa: E402

SRC = ROOT / 'third_party' / 'm850i-amn-idrive7-apps'
KIT = SRC / 'kit'
APP = SRC / 'apps' / 'amn_sideview'
BASE = ROOT / 'third_party' / 'cauliflowermossgrape-idrive7-apps' / 'kit'
CHECK = '--check' in sys.argv
problems, changed = [], []


def read(p):
    return Path(p).read_text(encoding='utf-8')


def write(p, text):
    if not CHECK:
        Path(p).write_text(text, encoding='utf-8', newline='\n')


def copy_if_different(src, dst, what):
    src, dst = Path(src), Path(dst)
    if not src.exists():
        problems.append('нет файла-источника %s' % src)
        return
    if dst.exists() and dst.read_bytes() == src.read_bytes():
        return
    changed.append(what)
    if not CHECK:
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dst)


def patch(path, old, new, what):
    text = read(path)
    if new in text:
        return
    if old not in text or text.count(old) != 1:
        problems.append('%s: не найден фрагмент «%s» (upstream изменился?)' % (Path(path).name, what))
        return
    changed.append('%s: %s' % (Path(path).name, what))
    write(path, text.replace(old, new))


def apply_words():
    base = json.loads(read(BASE / 'runtime' / 'locales' / 'ru.json'))
    base.update(T.words())
    path = KIT / 'runtime' / 'locales' / 'ru.json'
    text = json.dumps(base, ensure_ascii=False, indent=2) + '\n'
    if not path.exists() or read(path) != text:
        changed.append('ru.json: словарь (%d записей)' % len(base))
        write(path, text)
    return base


def check_font(words):
    atlas = json.loads(read(BASE / 'localization' / 'fonts' / 'cyrillic-ru.json'))
    glyphs = set()
    for size in atlas['sizes']:
        glyphs.update(int(k) for k in size['glyphs'])
    used = {ord(c) for v in T.words().values() for c in v}
    used.update(ord(c) for c in T.DESCRIPTION)
    missing = sorted(c for c in used if c > 127 and c not in glyphs)
    if missing:
        problems.append('в атласе шрифта нет символов: ' + ' '.join(repr(chr(c)) for c in missing))


def main():
    words = apply_words()
    check_font(words)
    copy_if_different(BASE / 'localization' / 'fonts' / 'cyrillic-ru.json',
                      KIT / 'localization' / 'fonts' / 'cyrillic-ru.json', 'кириллический атлас (localization)')
    copy_if_different(BASE / 'localization' / 'fonts' / 'cyrillic-ru.json',
                      KIT / 'runtime' / 'fonts' / 'cyrillic.json', 'кириллический атлас -> runtime/fonts/cyrillic.json')
    copy_if_different(BASE / 'runtime' / 'i18n.js', KIT / 'runtime' / 'i18n.js', 'i18n.js как в наборе cauliflowermossgrape')
    patch(KIT / 'runtime' / 'fonts.js',
          "    if (text && /[\\u3000-\\u9fff\\uff00-\\uffef]/.test(text)) name = 'cjk';",
          "    if (text && /[\\u3000-\\u9fff\\uff00-\\uffef]/.test(text)) name = 'cjk';\n"
          "    else if (name !== 'cjk' && text && /[\\u0400-\\u04ff]/.test(text)) name = 'cyrillic'; // ru",
          'кириллица -> семейство cyrillic')
    patch(KIT / 'tools' / 'localize.py',
          "    return version if language == 'en' else version + '-' + language.lower().replace('-', '.') + '.' + str(revisions.get(language, 1))",
          "    if language == 'ru':  # Магазин принимает только x.y.z; ревизия перевода уже внутри версии\n"
          "        return version\n"
          "    return version if language == 'en' else version + '-' + language.lower().replace('-', '.') + '.' + str(revisions.get(language, 1))",
          'версия пакета без суффикса для ru')
    # сборка без oap-sdk BMW (его нельзя распространять; блок головного устройства делает модуль сам)
    bp = KIT / 'tools' / 'build.py'
    patch(bp, "def build(app_id, language='en'):", "def build(app_id, language='en', no_sdk=False):", 'build(): параметр no_sdk')
    patch(bp, "    os.makedirs(os.path.join(src, 'node_modules', 'oap-sdk'))\n",
          "    if not no_sdk:\n        os.makedirs(os.path.join(src, 'node_modules', 'oap-sdk'))\n", 'без папки oap-sdk')
    patch(bp, "    shutil.copy(os.path.join(SDK, 'index.js'), os.path.join(src, 'node_modules', 'oap-sdk', 'index.js'))\n"
              "    shutil.copy(os.path.join(SDK, 'package.json'), os.path.join(src, 'node_modules', 'oap-sdk', 'package.json'))\n",
          "    if no_sdk:\n        shutil.rmtree(os.path.join(src, 'node_modules'), ignore_errors=True)\n    else:\n"
          "        shutil.copy(os.path.join(SDK, 'index.js'), os.path.join(src, 'node_modules', 'oap-sdk', 'index.js'))\n"
          "        shutil.copy(os.path.join(SDK, 'package.json'), os.path.join(src, 'node_modules', 'oap-sdk', 'package.json'))\n",
          'без копирования oap-sdk')
    patch(bp, "    parser.add_argument('apps', nargs='*')\n    args = parser.parse_args()",
          "    parser.add_argument('--no-sdk', action='store_true', help='archives without BMW oap-sdk, to publish')\n"
          "    parser.add_argument('apps', nargs='*')\n    args = parser.parse_args()", 'флаг --no-sdk')
    patch(bp, "        build(i, args.language)\n", "        build(i, args.language, no_sdk=args.no_sdk)\n", 'вызов build с no_sdk')
    path = APP / 'app.json'
    spec = json.loads(read(path))
    if spec.get('description') != T.DESCRIPTION or spec.get('version') != T.ru_version():
        changed.append('app.json: описание')
        spec['description'] = T.DESCRIPTION
        spec['version'] = T.ru_version()
        write(path, json.dumps(spec, ensure_ascii=False, indent=2) + '\n')
    notice = SRC / 'NOTICE.md'
    text = read(notice)
    if T.NOTICE_LINE not in text:
        changed.append('NOTICE.md: строка о переводе')
        write(notice, text.rstrip('\n') + '\n\n' + T.NOTICE_LINE + '\n')
    for c in changed:
        print(('нужно: ' if CHECK else 'сделано: ') + c)
    for p in problems:
        print('ОШИБКА: ' + p)
    if problems or (CHECK and changed):
        sys.exit(1)
    print('ok')


main()
