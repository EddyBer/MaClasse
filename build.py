"""Assemble Ma classe à partir de src/.

Produit dans dist/ :
- index.html      la page publiée, légère : polices et bibliothèques sont des fichiers à part dans
                  assets/, nommés d'après leur contenu, donc gardés en cache par le navigateur
                  d'une version à l'autre ;
- Ma-classe.html  la version autonome : un seul fichier qui contient tout, pour l'ordinateur
                  sans Internet (téléchargeable depuis « Réglages et sauvegarde ») ;
- version.json    le numéro de version, lu par l'application pour proposer les mises à jour.
- aide/           la page d'aide (aide/index.html) et ses captures d'écran (tests/captures_aide.py).

Usage : python build.py            (version de développement)
        VERSION=2026.12.14-abc1234 DATE=14/12/2026 python build.py
"""
import base64, datetime, hashlib, json, os, pathlib, re, shutil, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC, DIST = ROOT / 'src', ROOT / 'dist'
EXT = {'font/woff2': 'woff2', 'font/woff': 'woff', 'font/ttf': 'ttf', 'font/otf': 'otf',
       'application/font-woff': 'woff', 'application/x-font-ttf': 'ttf', 'application/font-sfnt': 'ttf'}

def h8(data): return hashlib.sha256(data).hexdigest()[:10]

def split(page, assets):
    """Sort les bibliothèques et les polices de la page ; renvoie la page allégée."""
    def lib(m):
        ident, code = m.group(1), m.group(2).encode('utf-8')
        name = f'{ident}.{h8(code)}.js'; (assets / name).write_bytes(code)
        return f'<script type="text/plain" id="{ident}" data-src="assets/{name}"></script>'
    page = re.sub(r'<script type="text/plain" id="(lib-[\w-]+)">(.*?)</script>', lib, page, flags=re.S)
    def font(m):
        mime, data = m.group(1), base64.b64decode(m.group(2))
        name = f'police-{h8(data)}.{EXT.get(mime, "bin")}'; (assets / name).write_bytes(data)
        return f"url(assets/{name})"
    page = re.sub(r'url\(data:([\w/+.-]+);base64,([A-Za-z0-9+/=]+)\)', font, page)
    return page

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
    full = shell.replace('/*@APP@*/\n', app, 1)
    if DIST.exists(): shutil.rmtree(DIST)
    assets = DIST / 'assets'; assets.mkdir(parents=True)
    (DIST / 'Ma-classe.html').write_text(full, encoding='utf-8')
    light = split(full, assets)
    (DIST / 'index.html').write_text(light, encoding='utf-8')
    if (ROOT / 'aide').exists(): shutil.copytree(ROOT / 'aide', DIST / 'aide')  # page d'aide et ses captures
    (DIST / 'version.json').write_text(json.dumps({'version': version or 'dev', 'date': date}, ensure_ascii=False), encoding='utf-8')
    ko = lambda p: round(p.stat().st_size / 1024)
    print(f"index.html : {ko(DIST / 'index.html')} Ko, + {len(list(assets.iterdir()))} fichiers en cache ({sum(ko(p) for p in assets.iterdir())} Ko)")
    print(f"Ma-classe.html (autonome) : {ko(DIST / 'Ma-classe.html')} Ko — version {version or 'de développement'}")

if __name__ == '__main__':
    main()
