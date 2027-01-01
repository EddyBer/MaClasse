"""Plusieurs ateliers modifiés d'un coup ; cahier pour remplaçant ; passage de l'ancienne base locale à la nouvelle."""
import asyncio, datetime, re
from playwright.async_api import async_playwright
from common import *
from donnees import CLASSE, PLANIF, ELEVES, SEED_ELEVES

TOUT = "s=>new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction(s).objectStore(s).getAll();t.onsuccess=()=>{q.result.close();r(t.result)}}})"
V8 = """()=>new Promise(r=>{const q=indexedDB.open('classe-maternelle',8);q.onupgradeneeded=()=>{const d=q.result;for(const s of ['ateliers','journaux','rotations','files','plannings','dossiers','documents','sequences','planches','programmations','progressions','plans','materiels'])d.createObjectStore(s,{keyPath:'id'});d.createObjectStore('meta',{keyPath:'key'});};
 q.onsuccess=()=>{window.__db=q.result;const t=q.result.transaction('ateliers','readwrite');t.objectStore('ateliers').put({id:'vieux',titre:'Ancien atelier',niveaux:['PS'],domaine:'',createdAt:1,updatedAt:1});t.oncomplete=r}})"""

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            # ancienne base (version 8), encore ouverte dans un autre onglet
            b, pg, errs = await newpage(p)
            vieux = await pg.context.new_page(); await vieux.goto(f'http://localhost:{PORT}/version.json'); await vieux.evaluate(V8)
            await pg.goto(URL + '#ateliers'); await pg.wait_for_timeout(1500)
            check('Fermez les autres onglets' in await pg.inner_text('#main'), 'ancien onglet ouvert : message clair')
            await vieux.close(); await pg.wait_for_timeout(2000)
            check('Ancien atelier' in await pg.inner_text('#main'), 'onglet fermé : l’application s’ouvre, les données d’avant sont là'); await b.close()

            b, pg, errs = await newpage(p, 1180, 820); await pg.clock.set_fixed_time(datetime.datetime(2026, 12, 8, 9, 0))
            await pg.goto(URL); await pg.wait_for_timeout(1000); await pg.evaluate(CLASSE); await pg.evaluate(PLANIF); await pg.evaluate(SEED_ELEVES, ELEVES)
            async def va(h): await pg.goto('about:blank'); await pg.goto(URL + h); await pg.wait_for_timeout(900)
            async def at(): return {x['id']: x for x in await pg.evaluate(TOUT, 'ateliers')}
            # ---- plusieurs fiches ----
            await va('#ateliers'); await pg.click('[data-act=lot-on]')
            for i in ('a1', 'a2', 'a3'): await pg.click(f'.tile[data-id={i}]')
            check('3 fiches cochées' in await pg.inner_text('.lot') and not await pg.locator('#dlg[open]').count(), 'cocher trois fiches, sans les ouvrir')
            avant = await at(); await pg.screenshot(path=str(OUT / 'lot.png'))
            await pg.click('[data-act=lot-modif]'); await pg.select_option('#lot-dom', 'Langage oral et écrit')
            G = lambda k: pg.locator(f'.lot-g[data-k={k}]')
            for z in (0, 1): await G('sousDomaines').locator('.toggle').nth(z).click()
            check(await G('sousDomaines').locator('select').input_value() == 'ajouter', 'choisir un sous-domaine : « Ajouter » proposé')
            await G('periodes').locator('.toggle', has_text='P3').click(); await G('niveaux').locator('select').select_option('remplacer'); await G('niveaux').locator('.toggle', has_text='GS').click()
            await pg.screenshot(path=str(OUT / 'lot-dialogue.png')); await pg.click('[data-act=lot-go]'); await pg.wait_for_timeout(700); ap = await at()
            check(all(ap[i]['domaine'] == 'Langage oral et écrit' and len(ap[i]['sousDomaines']) == 2 and 'P3' in ap[i]['periodes'] and ap[i]['niveaux'] == ['GS'] for i in ('a1', 'a2', 'a3')), 'domaine, sous-domaines, période et niveau changés sur les trois')
            check(ap['a4'] == avant['a4'] and ap['a1'].get('type') == avant['a1'].get('type') and ap['a1']['titre'] == avant['a1']['titre'], 'le reste ne bouge pas')
            await pg.click('[data-act=lot-modif]'); await G('sousDomaines').locator('.toggle').nth(0).click(); await G('sousDomaines').locator('select').select_option('retirer'); await pg.click('[data-act=lot-go]'); await pg.wait_for_timeout(600)
            x = await at(); check(all(len(x[i]['sousDomaines']) == 1 for i in ('a1', 'a2', 'a3')), 'retirer un sous-domaine')
            await pg.click('[data-act=lot-undo]'); await pg.wait_for_timeout(600); check(len((await at())['a2']['sousDomaines']) == 2, 'annuler la dernière modification')
            await pg.fill('#af-q', 'zzz'); await pg.wait_for_timeout(300); check('Touchez les fiches' in await pg.inner_text('.lot'), 'une fiche cachée par un filtre n’est plus cochée'); await pg.fill('#af-q', ''); await pg.wait_for_timeout(300)
            await pg.click('.tile[data-id=a5]'); await pg.click('.tile[data-id=a6]'); await pg.click('[data-act=lot-del]'); await pg.wait_for_timeout(900)
            check(not {'a5', 'a6'} & set(await at()) and len(await pg.evaluate(TOUT, 'corbeille')) == 2, 'deux fiches mises à la corbeille')
            await pg.click('[data-act=lot-fin]'); await pg.click('.tile[data-id=a1]'); await pg.wait_for_timeout(500); check(await pg.locator('#dlg[open]').count() == 1, 'Terminer : une fiche s’ouvre de nouveau')
            # ---- remplaçant ----
            await va('#plan'); await pg.click('[data-act=pl-new]'); await pg.wait_for_timeout(700)
            await va('#journaux/jx1'); await pg.click('a:has-text("Pour un remplaçant")'); await pg.wait_for_timeout(600)
            check(await pg.input_value('#rp-d') == '2026-12-08', 'ouvert depuis un cahier : sa date est proposée')
            await pg.select_option('#rp-n', '2'); et = await pg.inner_text('#rp-etat')
            check('cahier journal prêt' in et and 'pas encore de cahier' in et and '10 décembre' in et, 'deux jours de classe (le mercredi est sauté), état de chaque cahier')
            await pg.fill('[data-rpt=contacts]', 'ATSEM : Claire\nDirection : poste 12'); await pg.wait_for_timeout(900)
            nj = len(await pg.evaluate(TOUT, 'journaux')); await pg.screenshot(path=str(OUT / 'remplacant.png'), full_page=True)
            await pg.click('[data-act=rp-print]'); await pg.wait_for_timeout(900); t = await pg.locator('#print-root').text_content()
            check(await pg.locator('#print-root .rp-sec').count() == 7, 'sept parties : consignes, emploi du temps, deux cahiers, ateliers, élèves, plan')
            check('ATSEM : Claire' in t and 'Sécurité' not in t, 'seules les consignes remplies sont imprimées'); check('Cahier non préparé' in t and 'Élèves de la classe' in t and 'Ateliers prévus' in t, 'journée type pour le jour sans cahier, liste des élèves, ateliers')
            check(len(await pg.evaluate(TOUT, 'journaux')) == nj, 'imprimer ne crée aucun cahier')
            if CHROMIUM:
                pdf = await pg.pdf(path=str(OUT / 'remplacant.pdf'), prefer_css_page_size=True, print_background=True); print('pages', len(re.findall(rb'/Type\s*/Page[^s]', pdf)))
            await pg.uncheck('[data-rp=plan]'); await pg.uncheck('[data-rp=edt]'); await pg.wait_for_timeout(900); await va('#remplacant')
            check(not await pg.is_checked('[data-rp=plan]') and 'Claire' in await pg.input_value('[data-rpt=contacts]'), 'consignes et choix gardés')
            await pg.click('[data-act=rp-print]'); await pg.wait_for_timeout(500); check('Plan de classe' not in await pg.locator('#print-root').text_content(), 'partie décochée : pas imprimée')
            await pg.set_viewport_size({'width': 390, 'height': 844})
            for h in ('#remplacant', '#corbeille'): await va(h); check(await pg.evaluate('document.documentElement.scrollWidth') <= 392, f'{h} : tient sur un téléphone')
            check(not errs, 'aucune erreur JavaScript : ' + ' | '.join(errs)); await b.close()
    finally: srv.terminate()

asyncio.run(main())
