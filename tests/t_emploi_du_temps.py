"""Emploi du temps : journées types par jour de la semaine, vue de la semaine, domaines, volumes horaires,
cahiers créés à partir de la journée du bon jour, impression."""
import asyncio, datetime
from playwright.async_api import async_playwright
from common import *
from donnees import CLASSE

JOURNAUX = "new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction('journaux').objectStore('journaux').getAll();t.onsuccess=()=>r(t.result)}})"

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p, 1366, 900)
            await pg.clock.set_fixed_time(datetime.datetime(2026, 12, 8, 9, 0))
            await pg.goto(URL); await pg.wait_for_timeout(1200)
            await pg.evaluate(CLASSE)
            await pg.goto('about:blank'); await pg.goto(URL + '#edt'); await pg.wait_for_timeout(1200)
            jours = await pg.eval_on_selector_all('.edt-dh b', 'els=>els.map(e=>e.textContent)')
            check(jours == ['Lundi', 'Mardi', 'Jeudi', 'Vendredi'], f'une colonne par jour de classe ({jours})')
            check(await pg.locator('.edt-badge.own').count() == 0, 'au départ, tous les jours suivent la journée type commune')
            nb = await pg.locator('.edt-col').first.locator('.edt-b').count()
            check(nb == 9 and await pg.locator('.edt-b').count() == 36, f'les 9 créneaux de la journée type dans chaque colonne ({nb})')
            check(await pg.locator('.edt-col').first.locator('.edt-gap:has-text("Pause méridienne")').count() == 1, 'pause méridienne affichée')
            vol = await pg.inner_text('.edt-vol')
            check('Sieste et repos\t6 h 40' in vol, 'PS : 6 h 40 de sieste par semaine (1 h 40 × 4)')
            check('24 h 40' in await pg.inner_text('.edt-vol tfoot'), 'temps de classe par semaine : 24 h 40')
            chk = await pg.inner_text('.edt-checks')
            check('Une activité physique chaque jour' in chk and 'Récréations de 15 à 30 minutes' in chk, 'repères respectés par la journée type')
            await pg.screenshot(path=str(OUT / 'edt-semaine.png'), full_page=True)

            # lundi : sa propre journée type
            await pg.click('[data-act=edt-perso][data-wd="1"]'); await pg.wait_for_timeout(900)
            check(pg.url.endswith('#journaux/modele-1') and 'Journée type du lundi' in await pg.inner_text('.ed-date'), 'Personnaliser : la journée type du lundi s’ouvre')
            row = pg.locator('#jr-editor tr').filter(has=pg.locator('textarea[data-f=moment]')).nth(5)
            await row.locator('textarea[data-f=moment]').fill('Bibliothèque'); await row.locator('textarea').nth(1).fill('Emprunt de livres'); await pg.wait_for_timeout(900)
            check(await pg.locator('.jr-item.model.day:has-text("Lundi")').count() == 1, 'le lundi apparaît sous la journée type dans la liste')
            await pg.goto(URL + '#edt'); await pg.wait_for_timeout(900)
            check(await pg.locator('.edt-badge.own').count() == 1, 'lundi : journée propre')
            lun = pg.locator('.edt-col[data-wd="1"]')
            check(await lun.locator('.edt-b:has-text("Bibliothèque")').count() == 1 and await pg.locator('.edt-col[data-wd="2"] .edt-b:has-text("Bibliothèque")').count() == 0, 'la modification ne concerne que le lundi')
            check('n’ont pas de domaine' in await pg.inner_text('.edt-checks'), 'créneau sans domaine signalé')
            # choisir le domaine du créneau
            await lun.locator('.edt-b:has-text("Bibliothèque")').click(); await pg.wait_for_timeout(400)
            await pg.select_option('#dlg select[data-edt=commun]', 'langage'); await pg.click('[data-act=edt-save]'); await pg.wait_for_timeout(700)
            check('n’ont pas de domaine' not in await pg.inner_text('.edt-checks'), 'domaine choisi : plus de créneau à préciser')
            m1 = next(j for j in await pg.evaluate(JOURNAUX) if j['id'] == 'modele-1')
            check(any(c.get('domaine') == 'langage' and 'Biblioth' in c['moment'] for c in m1['creneaux']), 'domaine enregistré dans la journée du lundi')
            # activité physique retirée le lundi : signalée
            await lun.locator('.edt-b:has-text("Activités physiques")').click(); await pg.wait_for_timeout(400)
            await pg.select_option('#dlg select[data-edt=commun]', 'vie'); await pg.click('[data-act=edt-save]'); await pg.wait_for_timeout(700)
            check('Pas d’activité physique prévue : PS le lundi' in await pg.inner_text('.edt-checks'), 'journée sans activité physique signalée')
            await pg.screenshot(path=str(OUT / 'edt-lundi.png'), full_page=True)

            # cahiers : le lundi part de sa journée, le mardi de la commune
            await pg.goto(URL + '#journaux'); await pg.wait_for_timeout(700)
            for d in ['2026-12-14', '2026-12-15']:
                await pg.click('[data-act=j-new]'); await pg.wait_for_timeout(400)
                await pg.fill('#nj-date', d); await pg.click('[data-act=nj-create]'); await pg.wait_for_timeout(900)
            js = {j.get('date'): j for j in await pg.evaluate(JOURNAUX)}
            check(any('Biblioth' in c['moment'] for c in js['2026-12-14']['creneaux']), 'cahier du lundi 14 : journée type du lundi')
            check(not any('Biblioth' in c['moment'] for c in js['2026-12-15']['creneaux']) and any(c['moment'] == 'Lecture offerte' for c in js['2026-12-15']['creneaux']), 'cahier du mardi 15 : journée type commune')

            # impression
            await pg.goto(URL + '#edt'); await pg.wait_for_timeout(800)
            await pg.click('[data-act=edt-print]'); await pg.wait_for_timeout(200)
            check(await pg.locator('#print-root .edt-dh').count() == 4 and await pg.locator('#print-root .edt-vol').count() == 1, 'impression : la semaine et les volumes horaires')
            await pg.pdf(path=str(OUT / 'emploi-du-temps.pdf'), landscape=True, print_background=True) if CHROMIUM else None

            # retour à la journée commune
            await pg.goto('about:blank'); await pg.goto(URL + '#edt'); await pg.wait_for_timeout(900)
            await pg.click('[data-act=edt-drop][data-wd="1"]'); await pg.wait_for_timeout(700)
            check(await pg.locator('.edt-badge.own').count() == 0 and not any(j['id'] == 'modele-1' for j in await pg.evaluate(JOURNAUX)), 'Revenir à la commune : journée du lundi supprimée')
            check(not errs, 'aucune erreur JavaScript : ' + ' | '.join(errs))
            await b.close()
    finally:
        srv.terminate()

asyncio.run(main())
