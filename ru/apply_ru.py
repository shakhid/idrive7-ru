#!/usr/bin/env python3
"""Накладывает русский перевод на Cluster+ (chyiz/idrive7-cluster-plus).

    python3 ru/apply_ru.py            # наложить (повторный запуск безопасен)
    python3 ru/apply_ru.py --check    # только проверить, что всё уже наложено

Что делает (всё идемпотентно):
  1. добавляет слова из ru/translations.py в third_party/.../kit/runtime/locales/ru.json;
  2. кладёт кириллический атлас в kit/runtime/fonts/cyrillic.json (иначе буквы не рисуются)
     и проверяет, что в нём (kit/localization/fonts/cyrillic-ru.json) есть
     все символы перевода, и что сам набор шрифтов на месте;
  3. kit/tools/localize.py: версия пакета для ru без суффикса «-ru.1» (строго x.y.z);
  4. kit/runtime/i18n.js: единицы в составных строках (кВт, км/ч, об/мин, бар ...)
     и метка «показать как есть» для строк диагностики;
  5. apps/cluster_metrics: диагностика (DIAG_*) выводится буквально, название трека и
     исполнитель не переводятся, единицы расстояния на HUD идут через перевод;
  6. app.json: версия как у оригинала, описание, ссылка на репозиторий, заметка об авторстве;
  7. mgu-repo.json: сборка с --language ru; package.json: версия и команда сборки;
  8. правит ожидания автотестов (test/run_tests.js), на которые влияют п. 4-5.
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
import translations as T  # noqa: E402

VENDOR = ROOT / 'third_party' / 'cauliflowermossgrape-idrive7-apps'
KIT = VENDOR / 'kit'
APP = ROOT / 'apps' / 'cluster_metrics'
CHECK = '--check' in sys.argv
problems = []
changed = []


def read(p):
    return Path(p).read_text(encoding='utf-8')


def write(p, text):
    if CHECK:
        return
    Path(p).write_text(text, encoding='utf-8', newline='\n')


def patch(path, old, new, what):
    """Заменить old на new один раз. Уже наложено -> тихо пропустить. Нет ни old, ни new -> ошибка."""
    text = read(path)
    if new in text:
        return
    if old not in text:
        problems.append('%s: не найден фрагмент для «%s» (upstream изменился?)' % (Path(path).name, what))
        return
    if text.count(old) != 1:
        problems.append('%s: «%s» встречается %d раз, ожидался 1' % (Path(path).name, what, text.count(old)))
        return
    changed.append('%s: %s' % (Path(path).relative_to(ROOT), what))
    write(path, text.replace(old, new))


# --- 1. словарь -----------------------------------------------------------------------------
def apply_words():
    path = KIT / 'runtime' / 'locales' / 'ru.json'
    data = json.loads(read(path))
    new = T.words()
    overridden = [k for k in new if k in data and data[k] != new[k]]
    added = [k for k in new if k not in data]
    if added or overridden:
        data.update(new)
        changed.append('ru.json: +%d, изменено %d' % (len(added), len(overridden)))
        write(path, json.dumps(data, ensure_ascii=False, indent=2, sort_keys=False) + '\n')
    return overridden


# --- 2. шрифт -------------------------------------------------------------------------------
def check_font():
    atlas = KIT / 'localization' / 'fonts' / 'cyrillic-ru.json'
    if not atlas.is_file():
        problems.append('нет %s: положите кириллический атлас набора (kit/localization/fonts)' % atlas.relative_to(ROOT))
        return
    glyphs = set()
    for size in json.loads(read(atlas))['sizes']:
        glyphs.update(int(k) for k in size['glyphs'])
    used = set()
    for ru in T.words().values():
        used.update(ord(c) for c in ru)
    for _, ru in T.UNIT_RULES:
        used.update(ord(c) for c in re.sub(r'\$\d', '', ru))
    used.update(ord(c) for c in T.DESCRIPTION)
    missing = sorted(c for c in used if c not in glyphs)
    if missing:
        problems.append('в кириллическом атласе нет символов: ' + ' '.join(repr(chr(c)) for c in missing))


def install_font():
    """build.py копирует kit/runtime/fonts как есть, а fonts.js ищет семейство «cyrillic» в
    kit/runtime/fonts/cyrillic.json: кладём туда готовый атлас из kit/localization."""
    src = KIT / 'localization' / 'fonts' / 'cyrillic-ru.json'
    dst = KIT / 'runtime' / 'fonts' / 'cyrillic.json'
    if not src.is_file():
        return
    if not dst.is_file() or dst.read_bytes() != src.read_bytes():
        changed.append('кириллический шрифт -> kit/runtime/fonts/cyrillic.json')
        if not CHECK:
            dst.write_bytes(src.read_bytes())


# --- 3. версия пакета -------------------------------------------------------------------------
def patch_localize():
    patch(KIT / 'tools' / 'localize.py',
          "    return version if language == 'en' else version + '-' + language.lower().replace('-', '.') + '.1'",
          "    return version if language in ('en', 'ru') else version + '-' + language.lower().replace('-', '.') + '.1'",
          'версия пакета ru без суффикса')


# --- 4. i18n.js -----------------------------------------------------------------------------
def js_regex(pattern):
    return '/' + pattern + '/g'


def i18n_unit_block():
    rows = ',\n'.join('    [%s, %s]' % (js_regex(p), json.dumps(r, ensure_ascii=False)) for p, r in T.UNIT_RULES)
    return (
        "// ru: short unit tokens inside composite strings (\"12.4 kW\", \"1850 RPM\", \"OIL 172F\"); generated by ru/apply_ru.py\n"
        "const RU_UNIT_RULES = [\n" + rows + ",\n];\n"
        "function ruUnits(s) {\n"
        "    for (let i = 0; i < RU_UNIT_RULES.length; i++) s = s.replace(RU_UNIT_RULES[i][0], RU_UNIT_RULES[i][1]);\n"
        "    return s;\n"
        "}\n"
    )


def patch_i18n():
    path = KIT / 'runtime' / 'i18n.js'
    text = read(path)
    block = i18n_unit_block()
    marker_start = '// ru: short unit tokens'
    if marker_start in text:
        # блок уже есть: обновить, если перевод изменился
        new_text = re.sub(r'// ru: short unit tokens.*?\nfunction ruUnits\(s\) \{.*?\n\}\n', lambda m: block, text, count=1, flags=re.S)
        if new_text != text:
            changed.append('i18n.js: обновлены правила единиц')
            write(path, new_text)
    else:
        patch(path, "function t(value) {\n", block + "function t(value) {\n", 'правила единиц')
    patch(path,
          "    const s = String(value == null ? '' : value);\n    if (language === 'en') return s;",
          "    const s = String(value == null ? '' : value);\n"
          "    if (s.charCodeAt(0) === 1) return s.slice(1); // literal text (diagnostics): shown as is\n"
          "    if (language === 'en') return s;",
          'метка «показать как есть»')
    patch(path,
          "    if (cache.size >= 2048) cache.clear();",
          "    if (language === 'ru') out = ruUnits(out);\n    if (cache.size >= 2048) cache.clear();",
          'проход по единицам для ru')


# --- 5. приложение ----------------------------------------------------------------------------
def patch_app():
    main = APP / 'main.js'
    patch(main,
          "            ui.cells(name, 0, { Text1stRow: r1, Text2ndRow: r2 });",
          "            const lit = name.indexOf('DIAG_') === 0 ? '\\u0001' : ''; // диагностика не переводится\n"
          "            ui.cells(name, 0, { Text1stRow: lit + r1, Text2ndRow: lit + r2 });",
          'диагностика без перевода')
    ov = APP / 'overlay_renderer.js'
    patch(ov,
          "drawTextClean(cv, tInfo.text, fgCx, showAlbum ? 296 : 338, tInfo.size, COL.white, { font: 'bold', align: 'center' });",
          "drawTextClean(cv, tInfo.text, fgCx, showAlbum ? 296 : 338, tInfo.size, COL.white, { font: 'bold', align: 'center', literal: true });",
          'название трека без перевода')
    patch(ov,
          "drawTextClean(cv, aFit.text, fgCx, showAlbum ? 336 : 382, aFit.size, '#dde3ec', { font: 'label', align: 'center' });",
          "drawTextClean(cv, aFit.text, fgCx, showAlbum ? 336 : 382, aFit.size, '#dde3ec', { font: 'label', align: 'center', literal: true });",
          'исполнитель без перевода')
    patch(ov,
          "drawTextClean(cv, alFit.text, fgCx, 372, alFit.size, '#a6b9cf', { font: 'label', align: 'center' });",
          "drawTextClean(cv, alFit.text, fgCx, 372, alFit.size, '#a6b9cf', { font: 'label', align: 'center', literal: true });",
          'название альбома без перевода')
    # upstream рисует все надписи наложения с literal:true -> перевод никогда не применялся
    patch(ov,
          "function drawTextOutline(cv, str, x, y, size, color, opts) {\n    const o = Object.assign({ literal: true }, opts || {});",
          "function drawTextOutline(cv, str, x, y, size, color, opts) {\n    const o = Object.assign({ literal: false }, opts || {});",
          'надписи наложения (контур) через перевод')
    patch(ov,
          "function drawTextClean(cv, str, x, y, size, color, opts) {\n    const o = Object.assign({ literal: true }, opts || {});",
          "function drawTextClean(cv, str, x, y, size, color, opts) {\n    const o = Object.assign({ literal: false }, opts || {});",
          'надписи наложения (тень) через перевод')
    patch(APP / 'hud_nav_renderer.js',
          "const UOPTS = { font: 'bold', literal: true };",
          "const UOPTS = { font: 'bold' }; // единицы расстояния (км, м) идут через перевод",
          'единицы расстояния на HUD')


# --- 6. app.json ------------------------------------------------------------------------------
def patch_app_json():
    path = APP / 'app.json'
    text = read(path)
    spec = json.loads(text)
    before = json.dumps(spec, sort_keys=True)
    spec['version'] = T.ru_version()
    spec['title'] = 'Cluster+'
    spec['description'] = T.DESCRIPTION
    spec['repoTitle'] = T.REPO_TITLE
    spec['repoLink'] = T.REPO_LINK
    notices = spec.get('bundleNotices', [])
    if T.NOTICE_LINE not in notices:
        notices.insert(2, T.NOTICE_LINE)
    spec['bundleNotices'] = notices
    if json.dumps(spec, sort_keys=True) != before:
        changed.append('app.json: версия %s, описание, ссылка на репозиторий' % T.ru_version())
        write(path, json.dumps(spec, ensure_ascii=False, indent=2) + '\n')


def patch_configs():
    path = ROOT / 'mgu-repo.json'
    cfg = json.loads(read(path))
    args = cfg['apps']['build']['args']
    if '--language' not in args:
        cfg['apps']['build']['args'] = ['--language', 'ru'] + args
        changed.append('mgu-repo.json: --language ru')
        write(path, json.dumps(cfg, ensure_ascii=False, indent=2) + '\n')
    path = ROOT / 'package.json'
    pkg = json.loads(read(path))
    before = json.dumps(pkg, sort_keys=True)
    pkg['version'] = T.ru_version()
    pkg['scripts']['build'] = 'python3 third_party/cauliflowermossgrape-idrive7-apps/kit/tools/build.py --app-root . --stub-sdk --language ru cluster_metrics'
    pkg['scripts']['apply-ru'] = 'python3 ru/apply_ru.py'
    if json.dumps(pkg, sort_keys=True) != before:
        changed.append('package.json: версия и сборка')
        write(path, json.dumps(pkg, ensure_ascii=False, indent=2) + '\n')


# --- 8. автотесты -----------------------------------------------------------------------------
def patch_tests():
    path = ROOT / 'test' / 'run_tests.js'
    for old, new, what in TEST_PATCHES:
        patch(path, old, new, what)


TEST_PATCHES = [
    ("assert(enStrings.indexOf('github.com/chyiz/mgu-apps') >= 0, 'Settings footer must link to github.com/chyiz/mgu-apps');",
     "assert(enStrings.indexOf('github.com/shakhid/idrive7-ru') >= 0, 'Settings footer must link to github.com/shakhid/idrive7-ru');",
     'ссылка в подвале настроек'),
]


def main():
    overridden = apply_words()
    check_font()
    install_font()
    patch_localize()
    patch_i18n()
    patch_app()
    patch_app_json()
    patch_configs()
    patch_tests()
    for line in changed:
        print('  +', line)
    if overridden:
        print('  (переопределены записи набора: %s)' % ', '.join(overridden))
    if problems:
        print('ОШИБКИ:')
        for p in problems:
            print('  !', p)
        sys.exit(1)
    if CHECK and changed:
        print('Не всё наложено, запустите: python3 ru/apply_ru.py')
        sys.exit(2)
    print('Готово: Cluster+ %s (upstream %s)' % (T.ru_version(), T.UPSTREAM_VERSION))


if __name__ == '__main__':
    main()
