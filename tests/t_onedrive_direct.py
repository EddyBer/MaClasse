"""OneDrive en direct, avec Microsoft simulé : connexion, choix du dossier, envoi depuis l’ordinateur,
récupération sur un « iPad » sans accès aux dossiers, échanges entre les deux, connexion expirée."""
import asyncio, json, time, re, urllib.parse as U
from playwright.async_api import async_playwright
from common import *
from donnees import CLASSE as SEED
DRIVE = {}   # chemin minuscule -> {name, data, mtime, folder}
LOG = {'token': [], 'put': 0, 'fail_refresh': False, 'dl': 0}
GO = 1024 ** 3; QUOTA = {'used': int(3.2 * GO), 'total': 5 * GO, 'ko': False, 'n': 0}
def norm(p): return '/'.join(x for x in p.split('/') if x)
def mkdirs(p):
    parts = norm(p).split('/') if norm(p) else []
    for i in range(1, len(parts)+1):
        k = '/'.join(parts[:i]).lower()
        if k not in DRIVE: DRIVE[k] = {'name': parts[i-1], 'folder': True, 'mtime': time.time()}
def children(p):
    k = norm(p).lower(); pre = k + '/' if k else ''
    return [v for kk, v in DRIVE.items() if kk.startswith(pre) and '/' not in kk[len(pre):]]
def item(k, v):
    d = {'name': v['name'], 'lastModifiedDateTime': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(v['mtime']))}
    if v.get('folder'): d['folder'] = {'childCount': len(children(k))}; d['size'] = sum(len(x['data']) for kk, x in DRIVE.items() if kk.startswith(k + '/') and not x.get('folder'))
    else: d['file'] = {'mimeType': 'application/octet-stream'}; d['size'] = len(v['data']); d['@microsoft.graph.downloadUrl'] = 'https://dl.fake/' + U.quote(k); d['eTag'] = '"%s,%s"' % (k, v['mtime'])
    return d
CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Allow-Methods': 'GET,PUT,POST,DELETE,OPTIONS', 'Access-Control-Expose-Headers': 'Retry-After'}
async def handle(route):
    r = route.request; url = r.url; m = r.method
    if m == 'OPTIONS': return await route.fulfill(status=204, headers=CORS)
    if url.startswith('https://login.microsoftonline.com'):
        if '/authorize' in url:
            q = dict(U.parse_qsl(U.urlsplit(url).query))
            assert q['code_challenge_method'] == 'S256' and q['client_id'] == 'b6ffa5cf-bb51-4bc5-a5be-52c18eb373eb'
            # retour vers l'application par une page (plus fiable qu'une redirection simulée avec le moteur de Safari)
            dest = q['redirect_uri'] + '?code=CODE123&state=' + q['state']
            return await route.fulfill(status=200, content_type='text/html', body=f'<!doctype html><script>location.replace({json.dumps(dest)})</script>')
        f = dict(U.parse_qsl(r.post_data or '')); LOG['token'].append(f['grant_type'])
        if f['grant_type'] == 'refresh_token' and LOG['fail_refresh']:
            return await route.fulfill(status=400, headers=CORS, content_type='application/json', body=json.dumps({'error': 'invalid_grant', 'error_description': 'AADSTS70000: expired'}))
        assert f['grant_type'] != 'authorization_code' or f.get('code_verifier')
        return await route.fulfill(status=200, headers=CORS, content_type='application/json', body=json.dumps({'access_token': 'AT', 'expires_in': 3600, 'refresh_token': 'RT'}))
    if url.startswith('https://dl.fake/'):
        k = U.unquote(url[len('https://dl.fake/'):]); LOG['dl'] += 1
        return await route.fulfill(status=200, headers=CORS, body=DRIVE[k]['data'])
    assert r.headers.get('authorization') == 'Bearer AT', r.headers
    path = U.unquote(U.urlsplit(url).path)[len('/v1.0'):]
    if path == '/me': return await route.fulfill(status=200, headers=CORS, content_type='application/json', body=json.dumps({'displayName': 'Anne-Sophie', 'mail': 'eddy.bernardeau@hotmail.com'}))
    if path == '/me/drive':
        QUOTA['n'] += 1
        if QUOTA['ko']: return await route.fulfill(status=403, headers=CORS, content_type='application/json', body='{}')
        return await route.fulfill(status=200, headers=CORS, content_type='application/json', body=json.dumps({'quota': {'used': QUOTA['used'], 'total': QUOTA['total'], 'remaining': QUOTA['total'] - QUOTA['used'], 'state': 'normal'}}))
    sub = ''
    if path.startswith('/me/drive/root:'):
        rest = path[len('/me/drive/root:'):]
        if rest.endswith(':/content'): rest, sub = rest[:-9], 'content'
        elif rest.endswith(':/children'): rest, sub = rest[:-10], 'children'
        p = norm(rest)
    elif path == '/me/drive/root/children': p, sub = '', 'children'
    else: p = ''
    k = p.lower()
    J = lambda o, s=200: route.fulfill(status=s, headers=CORS, content_type='application/json', body=json.dumps(o))
    if sub == 'children' and m == 'GET':
        return await J({'value': [item((k + '/' if k else '') + v['name'].lower(), v) for v in children(p)]})
    if sub == 'children' and m == 'POST':
        name = json.loads(r.post_data)['name']; kk = (k + '/' if k else '') + name.lower()
        if kk in DRIVE: return await J({'error': {'message': 'exists'}}, 409)
        mkdirs((p + '/' if p else '') + name); return await J(item(kk, DRIVE[kk]), 201)
    if sub == 'content' and m == 'PUT':
        mkdirs('/'.join(p.split('/')[:-1])); DRIVE[k] = {'name': p.split('/')[-1], 'data': r.post_data_buffer or b'', 'mtime': time.time()}; LOG['put'] += 1
        return await J(item(k, DRIVE[k]), 201)
    if m == 'GET':
        if k not in DRIVE: return await J({'error': {'message': 'nf'}}, 404)
        return await J(item(k, DRIVE[k]))
    if m == 'DELETE':
        if k not in DRIVE: return await J({'error': {'message': 'nf'}}, 404)
        for kk in [x for x in DRIVE if x == k or x.startswith(k + '/')]: del DRIVE[kk]
        return await route.fulfill(status=204, headers=CORS)
    return await J({'error': {'message': 'unhandled ' + m + ' ' + path}}, 400)
async def ctx(b, ipad=False):
    c = await b.new_context(viewport={'width': 1024, 'height': 1300} if ipad else {'width': 1440, 'height': 950}, locale='fr-FR', has_touch=ipad)
    if ipad: await c.add_init_script('delete window.showDirectoryPicker; window.showDirectoryPicker = undefined;')
    await c.add_init_script("window.print=()=>{}; window.confirm=()=>true;")
    for pat in ['https://login.microsoftonline.com/**', 'https://graph.microsoft.com/**', 'https://dl.fake/**']: await c.route(pat, handle)
    pg = await c.new_page(); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    return c, pg, errs
async def main():
    s = server()
    mkdirs('Ma classe'); mkdirs('Documents')
    try:
        async with async_playwright() as p:
            b = await lancer(p)
            # --- ordinateur ---
            c1, A, e1 = await ctx(b)
            await A.goto(URL); await A.wait_for_timeout(1200); await A.evaluate(SEED)
            await A.goto('about:blank'); await A.goto(URL + '#reglages'); await A.wait_for_timeout(1200)
            check('Se connecter avec Microsoft' in await A.inner_text('.g-block'), 'réglages : bouton Se connecter avec Microsoft')
            await A.click('[data-act=g-login]'); await A.wait_for_timeout(2500)
            check(LOG['token'] == ['authorization_code'] and 'code=' not in A.url, 'connexion Microsoft : code échangé, adresse nettoyée')
            await A.wait_for_selector('[data-gp-in]', timeout=5000)
            check(await A.locator('[data-gp-in]').count() == 2, 'dossiers OneDrive listés')
            await A.click('[data-gp-in="Ma classe"]'); await A.wait_for_timeout(500)
            await A.click('[data-act=gp-ok]'); await A.wait_for_timeout(6000)
            files = sorted(k for k, v in DRIVE.items() if not v.get('folder'))
            check(any(f.endswith('index.json') for f in files) and any('/journaux/' in f for f in files), f'données envoyées dans OneDrive ({len(files)} fichiers)')
            # espace de stockage, dans les réglages
            esp = lambda: A.inner_text('#od-espace'); t = await esp()
            check('3,2 Go utilisés sur 5 Go (64 %)' in t and 'Il reste 1,8 Go' in t, 'espace OneDrive : utilisé, total et restant')
            check('Dossier de Ma classe :' in t and await A.locator('#od-espace .warn').count() == 0, 'taille du dossier de la classe, pas d’alerte')
            n0 = QUOTA['n']; await A.evaluate("location.hash='#accueil'"); await A.wait_for_timeout(400); await A.evaluate("location.hash='#reglages'"); await A.wait_for_timeout(800)
            check(QUOTA['n'] == n0 and '3,2 Go' in await esp(), 'pas de nouvelle lecture à chaque ouverture des réglages')
            QUOTA['used'] = int(4.7 * GO); await A.click('[data-act=od-espace]'); await A.wait_for_timeout(600); t = await esp()
            check('94 %' in t and 'Il reste moins de 10 % de place' in t, 'moins de 10 % : avertissement')
            await A.locator('#od-espace').screenshot(path=str(OUT / 'espace-onedrive.png'))
            QUOTA['used'] = 5 * GO; await A.click('[data-act=od-espace]'); await A.wait_for_timeout(600); check('est plein' in await esp(), 'OneDrive plein : avertissement')
            QUOTA['ko'] = True; await A.click('[data-act=od-espace]'); await A.wait_for_timeout(600); t = await esp()
            check('n’a pas pu être lu' in t and '5 Go' in t, 'lecture impossible : dit clairement, dernier chiffre gardé')
            QUOTA['ko'] = False; QUOTA['used'] = int(3.2 * GO); await A.click('[data-act=od-espace]'); await A.wait_for_timeout(600)
            check('3,2 Go' in await esp() and 'pas pu' not in await esp(), 'Actualiser')
            await A.wait_for_timeout(5000)
            check(any(k.startswith('ma classe/sauvegardes/automatiques/sauvegarde du ') for k in DRIVE), 'sauvegarde automatique enregistrée dans OneDrive')
            check('Enregistrement en direct' in await A.inner_text('.g-block'), 'réglages : OneDrive en direct actif')
            # --- iPad ---
            c2, B, e2 = await ctx(b, ipad=True)
            await B.goto(URL + '#onedrive'); await B.wait_for_timeout(1500)
            await B.click('[data-act=g-login]'); await B.wait_for_timeout(2000)
            await B.wait_for_selector('[data-gp-in]'); await B.click('[data-gp-in="Ma classe"]'); await B.wait_for_timeout(400)
            await B.click('[data-act=gp-ok]')
            try: await B.wait_for_function("[...document.querySelectorAll('dialog')].some(x=>x.open&&x.innerText.includes('Prendre le dossier'))", timeout=15000)
            except Exception: pass
            dlgtxt = await B.evaluate("(()=>{const d=[...document.querySelectorAll('dialog')].find(x=>x.open);return d?d.innerText:''})()")
            check('Prendre le dossier' in dlgtxt, f"iPad : question à la première connexion — fenêtre : {dlgtxt[:200]!r} — page : {(await B.inner_text('main'))[:200]!r} — erreurs : {e2}")
            await B.click('dialog[open] button:has-text("Prendre le dossier")'); await B.wait_for_timeout(5000)
            await B.goto(URL + '#journaux/jx1'); await B.wait_for_timeout(1500)
            check('Pâte à modeler' in await B.inner_text('main'), 'iPad : cahier journal récupéré depuis OneDrive')
            n_at = await B.evaluate("new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction('ateliers').objectStore('ateliers').count();t.onsuccess=()=>r(t.result)}})")
            check(n_at == 6, 'iPad : 6 ateliers récupérés')
            # modification sur l'iPad -> visible sur l'ordinateur
            inp = B.locator('main input').filter(has_text='').first
            ti = B.locator('input[data-f=titre], input[name=titre], .j-title input').first
            if await ti.count() == 0: ti = B.locator('main input[type=text], main input:not([type])').first
            await ti.fill('Galette des rois (modifié sur iPad)'); await ti.press('Tab'); await B.wait_for_timeout(5000)
            await A.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await A.wait_for_timeout(4000)
            await A.goto(URL + '#journaux/jx1'); await A.wait_for_timeout(1500)
            check('modifié sur iPad' in await A.evaluate("[...document.querySelectorAll('main input')].map(i=>i.value).join(' ')"), 'ordinateur : modification faite sur l’iPad reçue')
            # relève sans changement : seule l'étiquette de l'index est demandée, rien n'est téléchargé
            await A.wait_for_timeout(3000); LOG['dl'] = 0; puts = LOG['put']
            await A.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await A.wait_for_timeout(3000)
            check(LOG['dl'] == 0 and LOG['put'] == puts, f"relève sans changement : aucun téléchargement ni envoi ({LOG['dl']} / {LOG['put'] - puts})")
            # modification simultanée du même cahier journal sur les deux appareils
            tb = B.locator('input[data-f=titre], input[name=titre], .j-title input').first
            if await tb.count() == 0: tb = B.locator('main input[type=text], main input:not([type])').first
            await tb.fill('Version iPad'); await tb.press('Tab'); await B.wait_for_timeout(5000)
            ta = A.locator('input[data-f=titre], input[name=titre], .j-title input').first
            if await ta.count() == 0: ta = A.locator('main input[type=text], main input:not([type])').first
            await ta.fill('Version ordinateur'); await ta.press('Tab'); await A.wait_for_timeout(1200)
            msg = await A.inner_text('#toast')
            await A.wait_for_timeout(5000)
            titres = await A.evaluate("new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction('journaux').objectStore('journaux').getAll();t.onsuccess=()=>r(t.result.map(j=>j.titre))}})")
            check('Version ordinateur' in titres and any('Version iPad' in t and 'autre version' in t for t in titres), f'modification simultanée : les deux versions gardées {titres}')
            await A.wait_for_timeout(2500); msg = msg + ' ' + await A.inner_text('#toast')
            check('deux appareils' in msg, 'modification simultanée : message affiché')
            await B.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await B.wait_for_timeout(5000)
            tB = await B.evaluate("new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction('journaux').objectStore('journaux').getAll();t.onsuccess=()=>r(t.result.map(j=>j.titre))}})")
            check('Version ordinateur' in tB and any('autre version' in t for t in tB), f'iPad : reçoit les deux versions {tB}')
            # jeton expiré puis refus du renouvellement
            await A.evaluate("(()=>{const t=JSON.parse(localStorage.getItem('mc-graph'));t.exp=0;localStorage.setItem('mc-graph',JSON.stringify(t))})()")
            LOG['fail_refresh'] = True; LOG['token'].clear()
            await A.reload(); await A.wait_for_timeout(3500)
            check(LOG['token'] == ['refresh_token'] and 'Reconnecter OneDrive' in await A.evaluate("document.getElementById('disk-badge').innerText"), 'connexion expirée : badge Reconnecter OneDrive')
            LOG['fail_refresh'] = False
            await A.click('#disk-badge'); await A.wait_for_timeout(3000)
            check(await A.evaluate("document.getElementById('disk-badge').hidden"), 'reconnexion réussie')
            check(not [e for e in e1 + e2 if 'Failed to load resource' not in e and 'NotAllowedError' not in e and 'Connexion Microsoft' not in e], 'aucune erreur JavaScript : ' + '; '.join(e1 + e2))
            await b.close()
    finally: s.terminate()
if __name__ == '__main__': asyncio.run(main())
