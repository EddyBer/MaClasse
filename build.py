"""Assemble Ma classe en un seul fichier : dist/index.html (+ dist/version.json).

Usage : python build.py            (version de développement)
        VERSION=2026.12.14-abc1234 python build.py
Sur GitHub, la publication automatique fournit VERSION et DATE.
"""
import json, os, pathlib, shutil, subprocess, sys, datetime

ROOT = pathlib.Path(__file__).resolve().parent
SRC, DIST = ROOT / 'src', ROOT / 'dist'

def main():
    shell = (SRC / 'shell.html').read_text(encoding='utf-8')
    app = (SRC / 'app.js').read_text(encoding='utf-8')
    if '</script' in app.lower():
        sys.exit('app.js ne doit pas contenir la chaîne </script : elle couperait la page.')
    if shutil.which('node'):
        subprocess.run(['node', '-e', "new Function(require('fs').readFileSync(process.argv[1],'utf8'))", str(SRC / 'app.js')], check=True)
    version = os.environ.get('VERSION', '').strip()
    date = os.environ.get('DATE', '').strip() or datetime.date.today().strftime('%d/%m/%Y')
    if version:
        app = app.replace("'__APP_VERSION__'", json.dumps(version)).replace("'__APP_DATE__'", json.dumps(date))
    if '/*@APP@*/\n' not in shell:
        sys.exit('Repère /*@APP@*/ introuvable dans src/shell.html')
    out = shell.replace('/*@APP@*/\n', app, 1)
    DIST.mkdir(exist_ok=True)
    (DIST / 'index.html').write_text(out, encoding='utf-8')
    (DIST / 'version.json').write_text(json.dumps({'version': version or 'dev', 'date': date}, ensure_ascii=False), encoding='utf-8')
    print(f"dist/index.html : {round((DIST / 'index.html').stat().st_size / 1024)} Ko, version {version or 'de développement'}")

if __name__ == '__main__':
    main()
