#!/usr/bin/env python3
"""Накладывает русский перевод на System Monitor (hexlay/idrive7-system-monitor, apps/sys_monitor).

    python3 ru/apply_sysmonitor.py            # наложить (повторный запуск безопасен)
    python3 ru/apply_sysmonitor.py --check    # только проверить, что всё уже наложено

У System Monitor свой набор kit без русского: словаря и кириллического шрифта.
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
import sysmonitor_translations as T  # noqa: E402

SRC = ROOT / 'third_party' / 'hexlay-idrive7-system-monitor'
KIT = SRC / 'kit'
APP = SRC / 'apps' / 'sys_monitor'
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


UNIT_RULES = (
    '    [/(\\d\\s?)KB\\b/g, "$1КБ"], [/(\\d\\s?)MB\\b/g, "$1МБ"], [/(\\d\\s?)GB\\b/g, "$1ГБ"], [/(\\d\\s?)GHz\\b/g, "$1ГГц"],\n'
    '    [/(\\d) d\\b/g, "$1 д"], [/(\\d) h\\b/g, "$1 ч"], [/(\\d) min\\b/g, "$1 мин"], [/(\\d) s\\b/g, "$1 с"], [/(\\d\\s?)B\\b/g, "$1Б"],\n')
NOTICE_HEAD = ('# Notice\n\nSystem Monitor: hexlay/idrive7-system-monitor (GPL-3.0-or-later, `LICENSE`), built on '
               'cauliflowermossgrape/idrive7-apps (MIT, `LICENSE.MIT`). The Store is by Robert Nisipeanu.\n')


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
    # i18n.js как в наборе cauliflowermossgrape + единицы объёма, частоты и времени в составных строках
    # («1.2 GB», «2.0 GHz», «3 h 5 min»)
    i18n = read(BASE / 'runtime' / 'i18n.js')
    anchor = '    [/\\bCHG(?=\\s*\\+)/g, "ЗАР"],\n];'
    if i18n.count(anchor) != 1:
        problems.append('i18n.js набора: не найден конец списка единиц')
    else:
        i18n = i18n.replace(anchor, anchor[:-2] + UNIT_RULES + '];')
        if not (KIT / 'runtime' / 'i18n.js').exists() or read(KIT / 'runtime' / 'i18n.js') != i18n:
            changed.append('i18n.js: как в наборе cauliflowermossgrape + единицы МБ, ГБ, ГГц, ч, мин, с')
            write(KIT / 'runtime' / 'i18n.js', i18n)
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
    mp = APP / 'main.js'
    patch(mp, "const { t: translate } = require('./kit/i18n');", "const { t: translate, plural } = require('./kit/i18n');", 'импорт plural')
    patch(mp, "snap.procs.length + (snap.procs.length === 1 ? ' process' : ' processes')",
          "snap.procs.length + ' ' + plural(snap.procs.length, 'process', 'processes')", 'форма «процесс»')
    patch(mp, "            if (snap.ncpu) facts.push(snap.ncpu + ' cores');",
          "            if (snap.ncpu) facts.push(snap.ncpu + ' ' + plural(snap.ncpu, 'core', 'cores'));", 'форма «ядро» (итоги)')
    patch(mp, "fmtBytes(m.used) + ' of ' + fmtBytes(m.total)", "fmtBytes(m.used) + ' ' + translate('of') + ' ' + fmtBytes(m.total)", 'слово «из»')
    patch(mp, "snap.uptime != null) facts.push('up ' + fmtAge(snap.uptime));",
          "snap.uptime != null) facts.push(translate('up') + ' ' + fmtAge(snap.uptime));", 'время работы')
    patch(mp, "snap.load ? 'load ' + snap.load.one.toFixed(1) : snap.ncpu ? snap.ncpu + ' cores' : '';",
          "snap.load ? 'load ' + snap.load.one.toFixed(1) : snap.ncpu ? snap.ncpu + ' ' + plural(snap.ncpu, 'core', 'cores') : '';",
          'форма «ядро» (плитка)')
    patch(mp, "snap.ncpu ? snap.ncpu + ' cores' : '', t.cold]);",
          "snap.ncpu ? snap.ncpu + ' ' + plural(snap.ncpu, 'core', 'cores') : '', t.cold]);", 'форма «ядро» (страница «Процессор»)')
    path = APP / 'app.json'
    spec = json.loads(read(path))
    if spec.get('description') != T.DESCRIPTION or spec.get('version') != T.ru_version():
        changed.append('app.json: описание')
        spec['description'] = T.DESCRIPTION
        spec['version'] = T.ru_version()
        write(path, json.dumps(spec, ensure_ascii=False, indent=2) + '\n')
    notice = SRC / 'NOTICE.md'
    text = read(notice) if notice.exists() else NOTICE_HEAD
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
