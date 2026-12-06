#!/usr/bin/env python3
"""Сборка пакета с автоматическим языком (английский / русский по языку головного устройства).

    python3 ru/build_auto.py <корень набора> <app_id> [--no-sdk]

Корень набора — каталог с kit/tools/build.py (third_party/cauliflowermossgrape-idrive7-apps или
snorkmitzumi-idrive-apps). Английский пакет собирается штатным build.py, затем ru/auto_language
(по идее и коду DarkMuse1/idrive7-apps-ru, лицензия MIT) делает его двуязычным: словарь ru, шрифт,
подписка на язык HMI, многоязычные ресурсы Store и меню. Версия пакета без суффиксов (x.y.z).
"""
import argparse
import importlib
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
FALLBACK_KIT = HERE.parent / 'third_party' / 'cauliflowermossgrape-idrive7-apps' / 'kit'
sys.path.insert(0, str(HERE / 'auto_language'))
import auto_language  # noqa: E402
sys.path.insert(0, str(HERE))
from app_words import APP_WORDS  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('root')
    ap.add_argument('app')
    ap.add_argument('--app-root', help='корень репозитория с apps/<id> (если приложение лежит вне набора)')
    ap.add_argument('--no-sdk', action='store_true')
    ap.add_argument('--preview-only', action='store_true')
    args = ap.parse_args()
    root = Path(args.root).resolve()
    if args.app_root:  # набор chyiz находит приложения по --app-root
        sys.argv = [sys.argv[0], '--app-root', args.app_root]
    sys.path.insert(0, str(root / 'kit' / 'tools'))
    build = importlib.import_module('build')
    localize = importlib.import_module('localize')
    localize.package_version = lambda version, language: version
    build.package_version = localize.package_version

    def only_russian(kit, overlay=None):
        ru_json = Path(kit) / 'runtime' / 'locales' / 'ru.json'
        if not ru_json.exists():  # набор aref: своего ru.json нет, берём общий словарь набора Cluster+
            ru_json = FALLBACK_KIT / 'runtime' / 'locales' / 'ru.json'
        words = json.loads(ru_json.read_text(encoding='utf-8'))
        words.update(APP_WORDS.get(args.app, {}))
        return {'en': {}, 'ru': words}
    auto_language.collect_languages = only_russian

    import inspect
    params = inspect.signature(build.build).parameters
    if 'omit_sdk' in params:  # набор chyiz
        build.build(args.app, 'en', omit_sdk=args.no_sdk)
    elif len(params) <= 2:  # набор aref: build(app_id, language); флага --no-sdk нет, SDK не копируем сами
        real_copy = build.shutil.copy
        sdk_dir = str(getattr(build, 'SDK', '\0'))

        def copy_without_sdk(src, dst, *a, **k):
            if args.no_sdk and str(src).startswith(sdk_dir):
                return dst
            return real_copy(src, dst, *a, **k)
        build.shutil.copy = copy_without_sdk
        try:
            build.build(args.app, 'en')
        finally:
            build.shutil.copy = real_copy
        # в ядре aref текст на кириллице не направляется в кириллический атлас (в ядре Cluster+ направляется): добавляем правило
        fonts_js = Path(build.DIST) / args.app / 'source' / 'javascript' / 'kit' / 'fonts.js'
        src = fonts_js.read_text(encoding='utf-8')
        if 'u0400-\\u04ff' not in src:
            marker = "    if (text && /[\\u3000-\\u9fff\\uff00-\\uffef]/.test(text)) name = 'cjk';"
            if marker not in src:
                raise SystemExit('fonts.js: не найдено место для правила кириллицы')
            src = src.replace(marker, marker + "\n    else if (text && /[\\u0400-\\u04ff]/.test(text)) name = 'cyrillic';", 1)
            fonts_js.write_text(src, encoding='utf-8')
        empty = Path(build.DIST) / args.app / 'source' / 'node_modules' / 'oap-sdk'
        if args.no_sdk and empty.is_dir() and not any(empty.iterdir()):
            empty.rmdir()
    elif 'preview_only' not in params:  # набор M850i-amn (Side View)
        build.build(args.app, 'en', no_sdk=args.no_sdk)
    else:
        build.build(args.app, 'en', preview_only=args.preview_only, no_sdk=args.no_sdk)
    if args.preview_only:
        return
    spec = json.loads((Path(args.app_root or root) / 'apps' / args.app / 'app.json').read_text(encoding='utf-8'))
    fonts = {}
    if not (Path(build.KIT) / 'localization' / 'fonts' / 'cyrillic-ru.json').exists():
        for fam, name in [('cyrillic', 'cyrillic-ru.json'), ('korean', 'korean.json')]:
            if (FALLBACK_KIT / 'localization' / 'fonts' / name).exists():
                fonts[fam] = FALLBACK_KIT / 'localization' / 'fonts' / name
    audit = auto_language.configure_author_stage(build, args.app, spec, font_sources=fonts or None)
    print('auto-language: %s %s, языки %s' % (args.app, spec['version'], audit['languages']))


if __name__ == '__main__':
    main()
