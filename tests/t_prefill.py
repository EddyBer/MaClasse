"""Cahier journal pré-rempli par la planification : création, encadrement, mise à jour quand la
planification change (les ajouts à la main restent), export, bouton de la planification."""
import asyncio
from playwright.async_api import async_playwright
from common import *
from donnees import CLASSE, PLANIF

JOURNAUX = "new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction('journaux').objectStore('journaux').getAll();t.onsuccess=()=>r(t.result)}})"

def cell(j, debut, k):
    c = next((c for c in j['creneaux'] if c['debut'] == debut), None)
    return (c or {}).get('cells', {}).get(k, {'ateliers': []})

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p)
            await pg.goto(URL); await pg.wait_for_timeout(1200)
            await pg.evaluate(CLASSE); await pg.evaluate(PLANIF)
            await pg.goto('about:blank'); await pg.goto(URL + '#journaux'); await pg.wait_for_timeout(1200)
            # nouveau cahier pour le lundi 7 décembre : pré-rempli automatiquement
            await pg.click('[data-act=j-new]'); await pg.fill('#nj-date', '2026-12-07'); await pg.wait_for_timeout(200)
            await pg.click('[data-act=nj-create]'); await pg.wait_for_timeout(900)
            j = next(x for x in await pg.evaluate(JOURNAUX) if x.get('date') == '2026-12-07')
            c = cell(j, '09:20', 'PS'); check('a1' in c['ateliers'] and c.get('enc', {}).get('a1') == 'atsem', 'lundi 9 h 20, PS : pâte à modeler avec l’ATSEM')
            check(cell(j, '09:20', 'MS').get('enc', {}).get('a2') == 'enseignante' and cell(j, '09:20', 'GS').get('enc', {}).get('a3') == 'autonomie', 'MS avec l’enseignante, GS en autonomie')
            check('a5' in cell(j, '13:30', 'MS')['ateliers'], 'créneau de 13 h 30 ajouté pour l’atelier de l’après-midi')
            check(await pg.locator('.chip-enc[data-e=atsem]').count() >= 1, 'encadrement affiché sur l’étiquette de l’atelier')
            # ajout à la main dans la case PS de 9 h 20
            row = pg.locator('tr[data-cid]').filter(has=pg.locator('.chip-enc[data-e=atsem]')).first
            await row.locator('[data-act=link-atelier][data-k=PS]').click(); await pg.wait_for_timeout(300)
            await pg.click('#dlg2 .pk-item:has-text("Imagier")'); await pg.wait_for_timeout(700)
            # la planification change : on retire la pâte à modeler du lundi
            await pg.goto(URL + '#planification/plx'); await pg.wait_for_timeout(1200)
            chip = pg.locator('.pchip').filter(has_text='Pâte à modeler').first
            await chip.locator('[data-act=pl-rm]').click(); await pg.wait_for_timeout(900)
            await pg.goto(URL + '#journaux/' + j['id']); await pg.wait_for_timeout(1000)
            note = await pg.inner_text('.jr-plan')
            check('1 atelier à retirer' in note, f'bandeau : la planification a changé ({note[:80]}…)')
            await pg.click('[data-act=j-plan-apply]'); await pg.wait_for_timeout(900)
            j = next(x for x in await pg.evaluate(JOURNAUX) if x['id'] == j['id'])
            c = cell(j, '09:20', 'PS')
            check('a1' not in c['ateliers'] and 'a4' in c['ateliers'], 'pâte à modeler retirée, l’atelier ajouté à la main est gardé')
            check(await pg.locator('div.jr-plan').count() == 0, 'plus de bandeau une fois à jour')
            # encadrement réglable dans le cahier
            enc = lambda: pg.locator('.chip-enc[data-aid=a4][data-k=PS]').first
            avant = await enc().get_attribute('data-e')
            await enc().click(); await pg.wait_for_timeout(500)
            check(await enc().get_attribute('data-e') != avant, 'encadrement réglable dans le cahier')
            await pg.click('[data-act=j-print]'); await pg.wait_for_timeout(300)
            h = await pg.inner_html('#print-root')
            check('Avec l’enseignante' in h and 'En autonomie' in h, 'export : encadrement sous chaque atelier')
            # bouton de la planification : crée les cahiers manquants (jeudi, vendredi) et met à jour mardi
            await pg.goto(URL + '#planification/plx'); await pg.wait_for_timeout(1000)
            await pg.click('[data-act=pl-journaux]'); await pg.wait_for_timeout(2500)
            js = await pg.evaluate(JOURNAUX); dates = sorted(x['date'] for x in js if x.get('date'))
            check({'2026-12-10', '2026-12-11'} <= set(dates), f'cahiers du jeudi et du vendredi créés {dates}')
            jeu = next(x for x in js if x.get('date') == '2026-12-10')
            check('a6' in cell(jeu, '09:20', 'MS')['ateliers'], 'jeudi pré-rempli')
            mar = next(x for x in js if x['id'] == 'jx1')
            check('a4' in cell(mar, '09:20', 'PS')['ateliers'] and cell(mar, '09:20', 'GS').get('enc', {}).get('a2') == 'enseignante', 'mardi (cahier existant) mis à jour')
            check(not errs, 'aucune erreur JavaScript : ' + '; '.join(errs))
            await pg.goto(URL + '#journaux/' + j['id']); await pg.wait_for_timeout(800)
            await pg.screenshot(path=str(OUT / 'cahier-prerempli.png'))
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
