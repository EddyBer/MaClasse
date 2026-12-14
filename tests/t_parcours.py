"""Parcours complet : ateliers (PDF et Word), cahiers journaux, planification, séquences,
documentation, tous les onglets, affichage mobile et mode nuit."""
import asyncio
from playwright.async_api import async_playwright
from common import *

ONGLETS = ['accueil', 'ateliers', 'programmation', 'progressions', 'sequences', 'journaux', 'planification',
           'rotations', 'materiel', 'documentation', 'etiquettes', 'plan', 'reglages', 'onedrive']

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p)
            await pg.goto(URL + '#ateliers'); await pg.wait_for_timeout(600)
            async with pg.expect_file_chooser() as fc: await pg.click('[data-act=pick]')
            await (await fc.value).set_files([str(FIX / 'MS_boite_a_compter_maths.pdf'), str(FIX / 'GS_phonologie_syllabes.docx')])
            await pg.wait_for_function("document.querySelectorAll('.tile').length===2", timeout=20000)
            await pg.click('.tile:has-text("Phonologie")'); await pg.wait_for_selector('#ad-preview section.docx', timeout=15000); await pg.click('#dlg [data-act=close]')
            check(True, 'ateliers importés, aperçu Word affiché')
            await pg.goto(URL + '#journaux'); await pg.wait_for_timeout(400)
            await pg.click('[data-act=j-new]'); await pg.click('[data-act=nj-create]'); await pg.wait_for_timeout(400)
            await pg.click('[data-act=j-dup]'); await pg.click('[data-act=dj-go]'); await pg.wait_for_timeout(500)
            check(len(await pg.inner_text('#ed-date-label')) > 5, 'cahier journal créé et dupliqué')
            await pg.goto(URL + '#planification'); await pg.wait_for_timeout(300)
            await pg.click('#pl-editor [data-act=pl-new]'); await pg.click('[data-act=np-go]'); await pg.wait_for_timeout(400)
            await pg.locator('tr[data-tid]').first.locator('td.pc').first.locator('[data-act=pl-add]').click(); await pg.wait_for_timeout(200)
            await pg.click('#dlg2 [data-act=pp-niv][data-code=GS]'); await pg.click('#dlg2 .pk-item:has-text("Phonologie")'); await pg.wait_for_timeout(300)
            check(len(await pg.eval_on_selector_all('.pchip .chip-open', 'e=>e.map(x=>x.textContent)')) == 1, 'atelier placé dans la planification')
            await pg.click('.pchip-enc'); await pg.wait_for_timeout(200)
            check(await pg.inner_text('.pchip-enc') == 'ATSEM', 'encadrement réglable')
            await pg.goto(URL + '#sequences'); await pg.wait_for_timeout(300)
            await pg.click('#sq-editor [data-act=sq-new]'); await pg.wait_for_timeout(300)
            await pg.locator('.seance').first.locator('[data-act=se-add]').click(); await pg.wait_for_timeout(200)
            await pg.click('#dlg2 [data-act=pp-niv][data-code=MS]'); await pg.click('#dlg2 .pk-item:has-text("Boite")'); await pg.wait_for_timeout(300)
            check(len(await pg.eval_on_selector_all('.seance .chip-open', 'e=>e')) == 1, 'atelier ajouté à une séance')
            await pg.goto(URL + '#documentation'); await pg.wait_for_timeout(300)
            await pg.click('#dc-main [data-act=dc-folder-new]'); await pg.fill('#fd-nom', 'Anglais'); await pg.click('[data-act=fd-go]'); await pg.wait_for_timeout(400)
            check('Anglais' in await pg.inner_text('main'), 'dossier de documentation créé')
            for r in ONGLETS:
                await pg.goto(URL + '#' + r); await pg.wait_for_timeout(300)
                check(len((await pg.inner_text('main')).strip()) > 20, f'onglet « {r} » affiché')
            await pg.set_viewport_size({'width': 390, 'height': 844})
            for r in ['accueil', 'etiquettes', 'plan', 'reglages', 'onedrive']:
                await pg.goto(URL + '#' + r); await pg.wait_for_timeout(400)
                w = await pg.evaluate('document.documentElement.scrollWidth')
                check(w <= 392, f'pas de défilement horizontal sur téléphone : {r} ({w} px)')
            await pg.set_viewport_size({'width': 1440, 'height': 950})
            await pg.click('#theme-btn'); await pg.goto(URL + '#etiquettes'); await pg.wait_for_timeout(400)
            check(await pg.evaluate("document.documentElement.dataset.theme") == 'dark', 'mode nuit')
            check(not errs, 'aucune erreur JavaScript : ' + '; '.join(errs))
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
