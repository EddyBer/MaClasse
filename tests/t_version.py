"""Numéro de version affiché, et bandeau « nouvelle version disponible » quand le site change."""
import asyncio, json
from playwright.async_api import async_playwright
from common import *

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p)
            local = json.loads((DIST / 'version.json').read_text(encoding='utf-8'))['version']
            await pg.goto(URL); await pg.wait_for_timeout(1000)
            txt = await pg.inner_text('#app-ver')
            if local == 'dev':
                check(txt == 'Version de développement', 'version de développement affichée'); await b.close(); return
            check(local in txt, f'numéro de version affiché dans le menu : {txt}')
            await pg.set_viewport_size({'width': 768, 'height': 1024}); await pg.goto(URL + '#reglages'); await pg.wait_for_timeout(500)
            check(local in await pg.inner_text('#set-ver') and await pg.is_visible('#set-ver'), 'numéro de version visible dans Réglages, sur écran étroit')
            await pg.set_viewport_size({'width': 1440, 'height': 950})
            await pg.wait_for_timeout(5500)
            check(await pg.locator('#upd-bar').count() == 0, 'pas de bandeau quand la version en ligne est la même')
            await pg.route('**/version.json*', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps({'version': local + '-suivante', 'date': '15/12/2026'})))
            await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(800)
            check('nouvelle version' in (await pg.inner_text('#upd-bar')).lower(), 'bandeau « nouvelle version disponible »')
            async with pg.expect_navigation(): await pg.click('[data-upd=go]')
            check(True, 'le bouton Recharger recharge la page')
            check(not errs, 'aucune erreur JavaScript : ' + '; '.join(errs))
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
