"""Sous-domaines des ateliers et des séquences : réglages, choix multiple, recherche, fenêtres « + atelier »."""
import asyncio, datetime
from playwright.async_api import async_playwright
from common import *
from donnees import CLASSE, PLANIF

TOUT = "s=>new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction(s).objectStore(s).getAll();t.onsuccess=()=>r(t.result)}})"
ORAL, LIRE, NOMBRES = 'Acquérir le langage oral', 'Passer de l’oral à l’écrit : se préparer à apprendre à lire', 'Découvrir les nombres'

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p, 1180, 820)
            await pg.clock.set_fixed_time(datetime.datetime(2026, 12, 8, 9, 0))
            await pg.goto(URL); await pg.wait_for_timeout(1000); await pg.evaluate(CLASSE); await pg.evaluate(PLANIF)
            async def va(h): await pg.goto('about:blank'); await pg.goto(URL + h); await pg.wait_for_timeout(900)
            at = lambda l, i: next(x for x in l if x['id'] == i)
            await va('#ateliers')
            noms = await pg.locator('.tile h3').all_inner_texts(); total = len(noms)
            # fiche : plusieurs sous-domaines, seulement ceux du domaine
            a = await pg.evaluate(TOUT, 'ateliers'); a1, a2, a3 = a[0], a[1], a[2]
            async def fiche(x, dom, sous):
                await pg.locator(f'.tile[data-id="{x["id"]}"]').click(); await pg.wait_for_timeout(500)
                await pg.select_option('#dlg select[name=domaine]', ''); check('Choisissez d’abord un domaine' in await pg.inner_text('#ad-sous'), 'sans domaine : rien à choisir') if x is a1 else None
                await pg.select_option('#dlg select[name=domaine]', dom)
                for z in sous: await pg.locator('#ad-sous .toggle').get_by_text(z, exact=True).click()
                if x is a1:
                    check(await pg.locator('#ad-sous .toggle').count() == 3, 'les 3 sous-domaines officiels du langage')
                    await pg.select_option('#dlg select[name=domaine]', 'Premiers outils mathématiques')
                    check(await pg.locator('#ad-sous [aria-pressed=true]').count() == 0 and NOMBRES in await pg.inner_text('#ad-sous'), 'changer de domaine : ses sous-domaines à lui')
                    await pg.select_option('#dlg select[name=domaine]', dom)
                    check(await pg.locator('#ad-sous [aria-pressed=true]').count() == 2, 'revenir au domaine : choix retrouvés')
                await pg.wait_for_timeout(700); await pg.click('#dlg .dlg-head [data-act=close]'); await pg.wait_for_timeout(400)
            await fiche(a1, 'Langage oral et écrit', [ORAL, LIRE]); await fiche(a2, 'Langage oral et écrit', [LIRE]); await fiche(a3, 'Premiers outils mathématiques', [NOMBRES])
            check(at(await pg.evaluate(TOUT, 'ateliers'), a1['id'])['sousDomaines'] == [ORAL, LIRE], 'plusieurs sous-domaines enregistrés sur un atelier')
            check(ORAL in await pg.locator(f'.tile[data-id="{a1["id"]}"]').inner_text(), 'sous-domaines affichés sur la fiche de la bibliothèque')
            # recherche par filtre : au moins un
            await va('#ateliers')
            F = pg.locator('#af-sous'); tuiles = pg.locator('.tile')
            async def choisir(z): await F.locator('.toggle').get_by_text(z, exact=True).first.click(); await pg.wait_for_timeout(200)
            await F.locator('summary').click(); await choisir(ORAL)
            check(await tuiles.count() == 1, 'filtre : un sous-domaine')
            await choisir(NOMBRES); check(await tuiles.count() == 2, 'deux sous-domaines : ceux qui en ont au moins un')
            await pg.screenshot(path=str(OUT / 'sous-domaines-filtre.png'))
            await pg.select_option('#af-domaine', 'Premiers outils mathématiques'); await pg.wait_for_timeout(200)
            check(await tuiles.count() == 1 and await F.locator('.toggle').count() == 5, 'domaine choisi : seuls ses sous-domaines sont proposés')
            await pg.click('#af-sous [data-act=sd-vide]'); await pg.select_option('#af-domaine', ''); await pg.wait_for_timeout(200)
            check(await tuiles.count() == total, 'filtre effacé : toutes les fiches')
            await pg.fill('#af-q', 'apprendre à lire'); await pg.wait_for_timeout(300)
            check(await tuiles.count() == 2, 'recherche par le texte d’un sous-domaine')
            await pg.fill('#af-q', '')
            # fenêtres + atelier
            await va('#journaux/jx1'); await pg.locator('[data-act=link-atelier]').first.click(); await pg.wait_for_timeout(400)
            if await pg.locator('#dlg2 [data-act=pk-niv][aria-pressed=true]').count() == 1:
                for _ in range(1): await pg.locator('#dlg2 [data-act=pk-niv][aria-pressed=true]').click()
            await pg.click('#pk-sous summary'); await pg.locator('#pk-sous .toggle').get_by_text(ORAL, exact=True).click(); await pg.wait_for_timeout(200)
            check(await pg.locator('#pk-list .pk-item').count() == 1, 'fenêtre « + atelier » d’un cahier : filtre par sous-domaine')
            check((await pg.locator('#pk-list').bounding_box())['height'] >= 150, 'la liste garde sa place'); await pg.keyboard.press('Escape')
            await va('#planification/plx'); await pg.locator('[data-act=pl-add]').first.click(); await pg.wait_for_timeout(400)
            await pg.check('#pp-autres'); await pg.click('#pp-sous summary'); await pg.locator('#pp-sous .toggle').get_by_text(NOMBRES, exact=True).click(); await pg.wait_for_timeout(200)
            check(await pg.locator('#pp-list .pk-item').count() == 1, 'fenêtre « + atelier » de la planification : filtre par sous-domaine')
            await pg.click('[data-act=pp-new]'); await pg.fill('#pp-titre', 'Tri de perles'); await pg.select_option('#pp-dom', 'Premiers outils mathématiques')
            await pg.locator('#pp-sousn .toggle').get_by_text(NOMBRES, exact=True).click(); await pg.click('[data-act=pp-save]'); await pg.wait_for_timeout(700)
            check(next(x for x in await pg.evaluate(TOUT, 'ateliers') if x['titre'] == 'Tri de perles')['sousDomaines'] == [NOMBRES], 'nouvel atelier créé avec son sous-domaine')
            # séquence
            await va('#sequences'); await pg.locator('[data-act=sq-new]').first.click(); await pg.wait_for_timeout(700)
            await pg.select_option('[data-sf=domaine]', 'Langage oral et écrit')
            for z in [ORAL, LIRE]: await pg.locator('#sq-sous .toggle').get_by_text(z, exact=True).click()
            await pg.wait_for_timeout(800)
            check((await pg.evaluate(TOUT, 'sequences'))[0]['sousDomaines'] == [ORAL, LIRE], 'plusieurs sous-domaines sur une séquence')
            await pg.click('[data-act=sq-pdf]'); await pg.wait_for_timeout(100)
            check('Sous-domaines : ' + ORAL in (await pg.locator('#print-root').text_content()), 'sous-domaines dans l’export de la séquence')
            # réglages : ajouter, renommer, supprimer, liste officielle
            await va('#reglages'); R = pg.locator('.sd-reg[data-dom="Langage oral et écrit"]'); await R.locator('summary').click()
            T = R.locator('textarea'); l = (await T.input_value()).split('\n'); check(l[0] == ORAL and len(l) == 3, 'réglages : liste officielle au départ')
            async def ecrire(x): await T.fill('\n'.join(x)); await T.blur(); await pg.wait_for_timeout(700)
            await ecrire(['Parler et écouter'] + l[1:]); x = at(await pg.evaluate(TOUT, 'ateliers'), a1['id'])
            check(x['sousDomaines'] == ['Parler et écouter', LIRE], 'renommer dans les réglages renomme dans les ateliers')
            check((await pg.evaluate(TOUT, 'sequences'))[0]['sousDomaines'][0] == 'Parler et écouter', 'et dans les séquences')
            await ecrire(['Parler et écouter'] + l[1:] + ['Comptines']); await va('#ateliers'); await pg.select_option('#af-domaine', 'Langage oral et écrit')
            check('Comptines' in await pg.inner_text('#af-sous'), 'sous-domaine ajouté : proposé dans la recherche')
            await va('#reglages'); await R.locator('summary').click(); await ecrire(l[1:])
            check('Parler et écouter' in at(await pg.evaluate(TOUT, 'ateliers'), a1['id'])['sousDomaines'], 'supprimé des réglages : gardé sur les fiches qui l’utilisent')
            await R.locator('[data-act=sd-officiel]').click(); await pg.wait_for_timeout(500); check((await T.input_value()).split('\n')[0] == ORAL, 'retour à la liste officielle')
            D = pg.locator('[data-list=domaines]'); d = (await D.input_value()).split('\n'); d[d.index('Langage oral et écrit')] = 'Langage'; await D.fill('\n'.join(d)); await D.blur(); await pg.wait_for_timeout(800)
            x = at(await pg.evaluate(TOUT, 'ateliers'), a2['id']); check(x['domaine'] == 'Langage' and x['sousDomaines'] == [LIRE], 'domaine renommé : fiches et sous-domaines suivent')
            check(await pg.locator('.sd-reg[data-dom="Langage"] textarea').input_value() == '\n'.join(l), 'ses sous-domaines sont conservés')
            await pg.set_viewport_size({'width': 390, 'height': 844}); await va('#ateliers'); await pg.click('#af-sous summary')
            check(await pg.evaluate('document.documentElement.scrollWidth') <= 392, 'pas de défilement horizontal sur téléphone')
            check(not errs, 'aucune erreur JavaScript : ' + ' | '.join(errs)); await b.close()
    finally: srv.terminate()

asyncio.run(main())
