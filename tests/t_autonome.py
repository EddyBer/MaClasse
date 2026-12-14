"""Version publiée allégée (bibliothèques et polices en fichiers à part) et version autonome en un seul fichier."""
import asyncio, re
from playwright.async_api import async_playwright
from common import *

async def apercu(pg, url):
    await pg.goto(url + '#ateliers'); await pg.wait_for_timeout(800)
    async with pg.expect_file_chooser() as fc: await pg.click('[data-act=pick]')
    await (await fc.value).set_files([str(FIX / 'MS_boite_a_compter_maths.pdf'), str(FIX / 'GS_phonologie_syllabes.docx')])
    await pg.wait_for_function("document.querySelectorAll('.tile').length>=2", timeout=20000)
    await pg.click('.tile:has-text("Phonologie")'); await pg.wait_for_selector('#ad-preview section.docx', timeout=15000); await pg.click('#dlg [data-act=close]')
    await pg.click('.tile:has-text("Boite")'); await pg.wait_for_selector('#ad-preview canvas', timeout=15000); await pg.click('#dlg [data-act=close]')

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            idx = (DIST / 'index.html').read_text(encoding='utf-8')
            check(len(idx) < 700_000 and 'data-src="assets/lib-pdf.' in idx and 'url(assets/police-' in idx and ';base64,' not in idx[:600_000].split('<script>')[0], f'page publiée allégée ({len(idx) // 1024} Ko)')
            b, pg, errs = await newpage(p)
            reqs = []; pg.on('request', lambda r: reqs.append(r.url))
            await pg.goto(URL); await pg.wait_for_timeout(800)
            check(not any('lib-' in u for u in reqs), 'les bibliothèques ne sont pas chargées à l’ouverture')
            check(await pg.evaluate("document.fonts.check('16px Andika')"), 'police Andika chargée depuis son fichier')
            await apercu(pg, URL)
            check(any('lib-pdf.' in u for u in reqs) and any('lib-docx.' in u for u in reqs), 'aperçus PDF et Word : bibliothèques chargées à la demande')
            check(not errs, 'aucune erreur JavaScript (version publiée) : ' + '; '.join(errs))
            await b.close()
            b, pg, errs = await newpage(p)
            reqs = []; pg.on('request', lambda r: reqs.append(r.url))
            await apercu(pg, URL.replace('index.html', 'Ma-classe.html'))
            check(not any('/assets/' in u for u in reqs), 'version autonome : aucun fichier extérieur')
            await pg.goto(URL.replace('index.html', 'Ma-classe.html') + '#reglages'); await pg.wait_for_timeout(500)
            check(await pg.locator('a[href="Ma-classe.html"]').count() == 1, 'lien « télécharger la version autonome » dans Réglages')
            check(not errs, 'aucune erreur JavaScript (version autonome) : ' + '; '.join(errs))
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
