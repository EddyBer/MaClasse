"""Onglet Matériel : accès depuis l'accueil (vue du bon jour), vue par atelier et par jour,
coches enregistrées à part, ajouts, report à la semaine suivante, impression."""
import asyncio, datetime
from playwright.async_api import async_playwright
from common import *
from donnees import CLASSE, PLANIF

MAT = "(id)=>new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction('materiels').objectStore('materiels').get(id);t.onsuccess=()=>r(t.result||null)}})"

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p)
            await pg.clock.set_fixed_time(datetime.datetime(2026, 12, 7, 8, 0))
            await pg.goto(URL); await pg.wait_for_timeout(1000); await pg.evaluate(CLASSE); await pg.evaluate(PLANIF)
            await pg.goto('about:blank'); await pg.goto(URL + '#accueil'); await pg.wait_for_timeout(1000)
            q = await pg.inner_text('.mt-quick')
            check('Matériel du jour' in q and 'à préparer' in q, f'accueil : accès rapide « {q.strip()} »')
            await pg.click('.mt-quick'); await pg.wait_for_timeout(800)
            check(pg.url.endswith('#materiel/2026-12-07/jour/2026-12-07'), 'renvoie vers la vue par jour du bon jour')
            check(await pg.locator('.mt-day.focus[data-day="2026-12-07"]').count() == 1, 'lundi mis en avant')
            lundi = await pg.inner_text('.mt-day[data-day="2026-12-07"]')
            check('Pâte à modeler 4 couleurs' in lundi and 'Rouleaux' in lundi and 'aussi' in lundi, 'lundi : matériel détaillé, avec les autres jours d’usage')
            await pg.locator('.mt-day[data-day="2026-12-07"] [data-mk]').first.click(); await pg.wait_for_timeout(700)
            r = await pg.evaluate(MAT, 'mat-2026-12-07')
            check(r and len(r['coches']) == 1, 'coche enregistrée dans la fiche de la semaine')
            check('1 sur' in await pg.inner_text('.mt-prog'), 'progression mise à jour')
            # vue par atelier
            await pg.click('.mt-seg a:has-text("Par atelier")'); await pg.wait_for_timeout(500)
            cartes = await pg.locator('.mt-card .mt-at').all_inner_texts()
            check(len(cartes) == 6 and any(c.startswith('Pâte à modeler') for c in cartes), f'vue par atelier : {len(cartes)} ateliers')
            check(await pg.locator('.mt-ck.on').count() == 1, 'la coche se retrouve dans l’autre vue')
            # ajouts libres
            await pg.fill('#mt-new', 'Gouache bleue'); await pg.press('#mt-new', 'Enter'); await pg.wait_for_timeout(400)
            await pg.fill('#mt-new', 'Glaçons à congeler'); await pg.press('#mt-new', 'Enter'); await pg.wait_for_timeout(400)
            await pg.locator('[data-mx]').first.click(); await pg.wait_for_timeout(600)
            r = await pg.evaluate(MAT, 'mat-2026-12-07')
            check([x['texte'] for x in r['extras']] == ['Gouache bleue', 'Glaçons à congeler'] and r['extras'][0]['fait'], 'ajouts libres, cochables')
            await pg.click('[data-act=mt-hide]'); await pg.wait_for_timeout(300)
            check(await pg.locator('.mt-main .mt-ck.on').count() == 0, 'masquer ce qui est prêt')
            await pg.click('[data-act=mt-hide]')
            # impression
            await pg.click('[data-act=mt-print]'); await pg.wait_for_timeout(300)
            h = await pg.inner_html('#print-root')
            check('Matériel de la semaine' in h and 'Rouleaux' in h and 'Glaçons' in h, 'impression de la liste')
            # semaine suivante : report de ce qui n'est pas fait
            await pg.click('.page-head a[href^="#materiel/2026-12-14"]'); await pg.wait_for_timeout(600)
            t = await pg.inner_text('main')
            check('Aucune planification' in t and 'Glaçons à congeler' in t and 'Gouache bleue' not in t, 'semaine suivante : élément non fait proposé')
            await pg.click('[data-act=mt-report]'); await pg.wait_for_timeout(600)
            r2 = await pg.evaluate(MAT, 'mat-2026-12-14')
            check([x['texte'] for x in r2['extras']] == ['Glaçons à congeler'], 'élément reporté dans la nouvelle semaine')
            # accueil quand tout est prêt pour lundi
            await pg.goto(URL + '#materiel/2026-12-07/jour/2026-12-07'); await pg.wait_for_timeout(600)
            for _ in range(20):
                c = pg.locator('.mt-day[data-day="2026-12-07"] .mt-ck:not(.on)')
                if not await c.count(): break
                await c.first.click(); await pg.wait_for_timeout(250)
            await pg.wait_for_timeout(600); await pg.goto(URL + '#accueil'); await pg.wait_for_timeout(600)
            check('tout est prêt' in await pg.inner_text('.mt-quick'), 'accueil : « tout est prêt » une fois tout coché')
            await pg.goto(URL + '#planification/plx'); await pg.wait_for_timeout(800)
            check(await pg.locator('a[href="#materiel/2026-12-07"]').count() >= 1, 'lien depuis la planification')
            await pg.goto(URL + '#materiel/2026-12-07/jour'); await pg.wait_for_timeout(600)
            await pg.screenshot(path=str(OUT / 'materiel-jour.png'), full_page=True)
            await pg.click('.mt-seg a:has-text("Par atelier")'); await pg.wait_for_timeout(500)
            await pg.screenshot(path=str(OUT / 'materiel-atelier.png'), full_page=True)
            check(not errs, 'aucune erreur JavaScript : ' + '; '.join(errs))
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
