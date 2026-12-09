#!/usr/bin/env python3
"""Проверка: все подписи настроек (label, title, description, подписи вариантов) пяти приложений есть в русском словаре.

Сработает при обновлении оригинала, если появились новые строки: добавьте перевод в ru/source_words.py.
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from build_source import PROVIDERS, ROOT, LOCAL  # noqa: E402
from source_words import EXTRA_WORDS  # noqa: E402

SKIP_KEYS = {'signals', 'requires', 'texts', 'id', 'version', 'shared', 'vendor', 'loggingId', 'iconGlyph'}


def labels(obj, out, key=None):
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k in SKIP_KEYS:
                continue
            if isinstance(v, str) and k in ('label', 'title', 'description', 'hint', 'help'):
                out.add(v)
            else:
                labels(v, out, k)
    elif isinstance(obj, list):
        if key == 'options':
            for o in obj:  # [значение, подпись]
                if isinstance(o, list) and len(o) == 2 and isinstance(o[1], str):
                    out.add(o[1])
                else:
                    labels(o, out, None)
        else:
            for o in obj:
                labels(o, out, None)


def main():
    bad = 0
    for app, (provider, rel) in sorted(PROVIDERS.items()):
        words = json.loads((LOCAL / 'localization' / provider / 'ru.json').read_text(encoding='utf-8'))
        words.update(EXTRA_WORDS.get(provider, {}))
        words.update(EXTRA_WORDS.get(app, {}))
        spec = json.loads((ROOT / rel / 'apps' / app / 'app.json').read_text(encoding='utf-8'))
        found = set()
        labels(spec, found)
        miss = sorted(s for s in found if s not in words and re.search(r'[A-Za-z]{4,}', s) and not (len(s) <= 14 and re.search(r'\d', s)))
        for s in miss:
            print('%s: нет перевода: %r' % (app, s[:120]))
        bad += len(miss)
        print('%s: проверено %d строк, без перевода %d' % (app, len(found), len(miss)))
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
