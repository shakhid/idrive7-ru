#!/usr/bin/env python3
"""Упаковывает утилиту (tool) для MGU Store: <id>@<version>.tgz из папки с component.json.

    python3 release/pack_tool.py <папка с component.json> <куда положить>

Формат такой же, как у deploy/hu artifact из robertnisipeanu/mgu-store (docs: deploy/README.md, «Artifacts»):
в корне tgz — component.json (с sha256 каждого файла), files/<path>, units/<name>, dropins/<unit>.d/<name>.
Записи отсортированы по имени, владелец 0:0, одно время изменения, gzip без времени — один и тот же вход даёт
одни и те же байты.
"""
import gzip
import hashlib
import io
import json
import os
import re
import sys
import tarfile
from pathlib import Path

MTIME = 1735689600  # 2025-01-01, как фиксированное время сборки


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def safe_rel(p):
    return isinstance(p, str) and p != '' and not p.startswith('/') and '..' not in p.split('/') and '\\' not in p


def main():
    comp_dir, out_dir = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
    c = json.loads((comp_dir / 'component.json').read_text(encoding='utf-8'))
    cid = c.get('id', '')
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]*', cid) or c.get('kind') != 'tool' or \
            not re.fullmatch(r'\d+\.\d+\.\d+', c.get('version', '')):
        raise SystemExit('component.json: нужны id (a-z, 0-9, -), kind "tool" и версия x.y.z')
    if c.get('build'):
        raise SystemExit('component.json: "build" здесь не поддерживается (бинарник уже собран и лежит в папке)')
    entries = []
    files = []
    for f in c.get('files', []):
        if not safe_rel(f.get('path')) or not re.fullmatch(r'[0-7]{3,4}', f.get('mode', '')):
            raise SystemExit('component.json: плохая запись files[]: %r' % (f,))
        src = comp_dir / (f.get('from') or f['path'])
        if not src.is_file():
            raise SystemExit('%s: нет файла %s' % (cid, src))
        data = src.read_bytes()
        entries.append(('files/' + f['path'], data, int(f['mode'], 8)))
        files.append({'path': f['path'], 'mode': f['mode'], 'sha256': sha256(data)})
    units = []
    for u in c.get('units', []):
        if not safe_rel(u.get('name')) or '/' in u['name']:
            raise SystemExit('component.json: плохое имя unit: %r' % (u,))
        src = comp_dir / (u.get('from') or u['name'])
        if not src.is_file():
            raise SystemExit('%s: нет unit-файла %s' % (cid, src))
        entries.append(('units/' + u['name'], src.read_bytes(), 0o644))
        units.append({'name': u['name'], 'runsInSafeMode': True} if u.get('runsInSafeMode') is True else {'name': u['name']})
    dropins = []
    for d in c.get('dropins', []):
        src = comp_dir / (d.get('from') or d['name'])
        if not src.is_file():
            raise SystemExit('%s: нет drop-in %s' % (cid, src))
        entries.append(('dropins/%s.d/%s' % (d['unit'], d['name']), src.read_bytes(), 0o644))
        dropins.append({'unit': d['unit'], 'name': d['name']})
    manifest = {
        'id': c['id'], 'kind': c['kind'], 'version': c['version'], 'title': c.get('title') or c['id'],
        'description': c.get('description', ''), 'files': files, 'units': units,
        'enable': c.get('enable', []), 'recmgr': c.get('recmgr', []), 'restart': c.get('restart', []),
    }
    if dropins:
        manifest['dropins'] = dropins
    if 'internet' in c:
        manifest['internet'] = c['internet']
        manifest['uids'] = c.get('uids')
    for k in ('mguHmi', 'mguProvides', 'keepRunning', 'crashNames', 'postInstall', 'check', 'activate', 'deactivate'):
        if k in c:
            manifest[k] = c[k]
    entries.append(('component.json', (json.dumps(manifest, indent=2, ensure_ascii=False) + '\n').encode('utf-8'), 0o644))
    entries.sort(key=lambda e: e[0])
    raw = io.BytesIO()
    with tarfile.open(fileobj=raw, mode='w', format=tarfile.USTAR_FORMAT) as tf:
        for name, data, mode in entries:
            info = tarfile.TarInfo(name)
            info.size, info.mode, info.mtime = len(data), mode, MTIME
            info.uid = info.gid = 0
            info.uname = info.gname = ''
            tf.addfile(info, io.BytesIO(data))
    out_dir.mkdir(parents=True, exist_ok=True)
    out = out_dir / ('%s@%s.tgz' % (c['id'], c['version']))
    with open(out, 'wb') as fh:
        with gzip.GzipFile(filename='', mode='wb', fileobj=fh, mtime=0, compresslevel=9) as gz:
            gz.write(raw.getvalue())
    print(out)


if __name__ == '__main__':
    main()
