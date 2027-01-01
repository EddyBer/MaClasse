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
            nb = await pg.locator('.edt-b[data-wd="1"]').count()
            check(nb == 9 and await pg.locator('.edt-b').count() == 36, f'les 9 créneaux de la journée type dans chaque colonne ({nb})')
            check(await pg.locator('.edt-gap:has-text("Pause méridienne")').count() == 1, 'pause méridienne affichée')
            vol = await pg.inner_text('.edt-vol')
            check('Sieste et temps calme\t6 h 40' in vol, 'PS : 6 h 40 de sieste par semaine (1 h 40 × 4)')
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
            B = lambda wd, t: pg.locator(f'.edt-b[data-wd="{wd}"]:has-text("{t}")')
            check(await B(1, 'Bibliothèque').count() == 1 and await B(2, 'Bibliothèque').count() == 0, 'la modification ne concerne que le lundi')
            check('n’ont pas de domaine' in await pg.inner_text('.edt-checks'), 'créneau sans domaine signalé')
            # choisir le domaine du créneau
            await B(1, 'Bibliothèque').click(); await pg.wait_for_timeout(400)
            await pg.click('#dlg .dom[data-k=langage]'); await pg.click('[data-act=edt-save]'); await pg.wait_for_timeout(700)
            check('n’ont pas de domaine' not in await pg.inner_text('.edt-checks'), 'domaine choisi : plus de créneau à préciser')
            m1 = next(j for j in await pg.evaluate(JOURNAUX) if j['id'] == 'modele-1')
            check(any(c.get('domaines') == ['langage'] and 'Biblioth' in c['moment'] for c in m1['creneaux']), 'domaine enregistré dans la journée du lundi')
            # activité physique retirée le lundi : signalée
            await B(1, '10:35 –').click(); await pg.wait_for_timeout(400)
            await pg.click('#dlg .dom[data-k=vie]'); await pg.click('[data-act=edt-save]'); await pg.wait_for_timeout(700)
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

            # ---- nouvelle grille : domaines officiels, modalité, commentaire, hauteur, fusion, modification ----
            await pg.goto(URL + '#edt'); await pg.wait_for_timeout(800)
            modeles = lambda js: {j['id']: j for j in js if j.get('estModele')}
            check('Le développement et la structuration du langage oral et écrit' in await B(2, 'Lecture offerte').inner_text(), 'nom officiel du domaine écrit dans la case')
            check('Agir, s’exprimer, comprendre à travers les activités physiques' in await B(2, '10:35 –').inner_text(), 'nom officiel des activités physiques')
            h0 = (await B(2, '09:20 –').bounding_box())['height']
            await B(2, '09:20 –').click(); await pg.wait_for_timeout(300)
            z = pg.locator('#dlg .edt-zone[data-zone=PS]')
            await z.locator('.dom[data-k=maths]').click(); await z.locator('.dom[data-k=arts]').click(); await z.locator('.mod[data-k=autonomie]').click()
            await z.locator('[data-note]').fill('Prévoir les barquettes et les gommettes, installer la table près de la fenêtre. ' * 4)
            await pg.locator('#dlg .edt-zone[data-zone=MS] .mod[data-k=dirige]').click()
            await pg.screenshot(path=str(OUT / 'edt-dialogue.png'))
            await pg.click('[data-act=edt-save]'); await pg.wait_for_timeout(700)
            t = await B(2, '09:20 –').inner_text()
            check('L’acquisition des premiers outils mathématiques' in t and 'activités artistiques' in t, 'deux domaines officiels dans la même case')
            check('En autonomie' in t and 'Dirigé' in t and 'Prévoir les barquettes' in t, 'modalité de chaque niveau et commentaire affichés')
            check((await B(2, '09:20 –').bounding_box())['height'] > h0 + 40, 'la case grandit avec son texte')
            check(await pg.evaluate("[...document.querySelectorAll('.edt-b,.edt-l')].every(e=>e.scrollHeight<=e.clientHeight+2&&e.scrollWidth<=e.clientWidth+2)"), 'aucun texte coupé')
            check('Prévoir' in await B(5, '09:20 –').inner_text() and 'Prévoir' not in await B(1, '09:20 –').inner_text(), 'journée commune : vaut pour mardi, jeudi et vendredi, pas pour le lundi personnalisé')
            # couleur choisie à la main, indépendante des domaines
            fond = lambda wd, t: B(wd, t).evaluate('e=>getComputedStyle(e).backgroundColor')
            check(await fond(2, 'Lecture offerte') == await fond(2, '10:35 –'), 'sans choix : même fond neutre, quel que soit le domaine')
            check(await pg.locator('.edt-leg, .edt-sw, .edt-pas').count() == 0, 'plus de code couleur des domaines')
            await B(2, 'Lecture offerte').click(); await pg.wait_for_timeout(300)
            await pg.click('#dlg .dom[data-k=langage]'); await pg.click('#dlg .dom[data-k=arts]')
            await pg.click('#dlg .edt-coul[data-h="#BFE3C4"]')
            check(await pg.get_attribute('#dlg .dom[data-k=arts]', 'aria-pressed') == 'true', 'choisir une couleur garde les autres saisies')
            await pg.click('[data-act=edt-save]'); await pg.wait_for_timeout(700)
            check(await fond(2, 'Lecture offerte') == 'rgb(191, 227, 196)', 'couleur choisie appliquée à toute la case')
            check(await B(2, 'Lecture offerte').locator('.edt-off').evaluate('e=>[e,...e.children].every(x=>getComputedStyle(x).backgroundColor==="rgba(0, 0, 0, 0)")'), 'les deux domaines sont écrits par-dessus, sans couleur')
            check(await B(2, 'Lecture offerte').locator('.edt-off').inner_text() == 'Domaines : Le développement et la structuration du langage oral et écrit, Agir, s’exprimer, comprendre à travers les activités artistiques', 'domaines sur une ligne, séparés par une virgule')
            px = lambda q: B(2, 'Lecture offerte').locator(q).first.evaluate('e=>parseFloat(getComputedStyle(e).fontSize)')
            check(await px('.edt-h b') >= 17 and await px('.edt-off') < await px('.edt-tx'), 'titre en grand, domaines plus petits que l’activité')
            await B(2, 'Lecture offerte').click(); await pg.wait_for_timeout(300)
            # sélecteur de l'iPad : plusieurs touches de suite, le champ ne doit jamais être remplacé (sinon il se ferme)
            await pg.evaluate("window.__coul=document.querySelector('#dlg [data-coul]')")
            for h in ['#aa3355', '#335577', '#203050']:
                await pg.evaluate("h=>{const i=window.__coul;i.value=h;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}", h)
            check(await pg.evaluate("window.__coul.isConnected && window.__coul===document.querySelector('#dlg [data-coul]') && document.querySelector('#dlg').open"), 'le sélecteur de couleur reste ouvert pendant le choix')
            check(await pg.locator('#dlg .edt-autre.on').count() == 1 and await pg.locator('#dlg .edt-coul[aria-checked=true]').count() == 0, 'la couleur personnalisée est marquée comme choisie')
            await pg.click('[data-act=edt-save]'); await pg.wait_for_timeout(700)
            check(await B(2, 'Lecture offerte').locator('.edt-h').evaluate('e=>getComputedStyle(e).color') == 'rgb(255, 255, 255)', 'autre couleur foncée : texte en blanc')
            await B(2, 'Lecture offerte').click(); await pg.wait_for_timeout(300); await pg.click('#dlg .edt-coul.sans'); await pg.click('[data-act=edt-save]'); await pg.wait_for_timeout(700)
            check(await fond(2, 'Lecture offerte') == await fond(2, '10:35 –'), 'Sans couleur : retour au fond neutre')
            # pause méridienne et temps calme saisis comme créneaux : ni domaine à préciser, ni temps de classe pour la pause
            tot = await pg.inner_text('.edt-vol tfoot')
            await pg.click('.page-head [data-act=edt-new]'); await pg.wait_for_timeout(300)
            await pg.fill('#dlg [data-c=debut]', '11:30'); await pg.fill('#dlg [data-c=fin]', '13:20'); await pg.fill('#dlg [data-c=moment]', 'Pause méridienne'); await pg.click('[data-act=edt-save]'); await pg.wait_for_timeout(700)
            check('à préciser' not in await B(2, 'Pause méridienne').inner_text() and await pg.inner_text('.edt-vol tfoot') == tot, 'pause méridienne : pas de domaine, pas comptée dans le temps de classe')
            await B(2, 'Pause méridienne').click(); await pg.wait_for_timeout(300); await pg.click('[data-act=edt-del]'); await pg.wait_for_timeout(700)
            await B(1, 'Pause méridienne').click(); await pg.wait_for_timeout(300); await pg.click('[data-act=edt-del]'); await pg.wait_for_timeout(700)
            # fusion mardi + jeudi
            await B(2, 'Lecture offerte').click(); await pg.wait_for_timeout(300)
            await pg.click('#dlg .jour[data-d="5"]'); await pg.click('[data-act=edt-save]'); await pg.wait_for_timeout(200)
            check(await pg.locator('#dlg[open]').count() == 1, 'jours qui ne se suivent pas : refusé')
            await pg.click('#dlg .jour[data-d="5"]'); await pg.click('#dlg .jour[data-d="4"]'); await pg.click('[data-act=edt-save]'); await pg.wait_for_timeout(700)
            f = pg.locator('.edt-b.fus'); check(await f.count() == 1 and await f.get_attribute('data-jours') == '2 4', 'case fusionnée mardi et jeudi')
            check((await f.bounding_box())['width'] > 1.9 * (await B(5, 'Lecture offerte').bounding_box())['width'], 'la case fusionnée occupe deux colonnes')
            # fusion avec un jour au contenu différent (lundi, bibliothèque)
            await pg.click('[data-act=edt-unfuse]'); await pg.wait_for_timeout(600)
            check(await pg.locator('.edt-b.fus').count() == 0, 'Tout séparer')
            await pg.click('[data-act=edt-fuse]'); await pg.wait_for_timeout(700)
            check(await pg.locator('.edt-b[data-jours="1 2 4 5"]:has-text("Récréation")').count() == 2 and await pg.locator('.edt-b[data-jours="2 4 5"]:has-text("Lecture offerte")').count() == 1, 'Fusionner les cases identiques : par jours qui se suivent')
            await pg.goto('about:blank'); await pg.goto(URL + '#edt'); await pg.wait_for_timeout(900)
            check(await pg.locator('.edt-b.fus').count() > 3, 'les fusions sont enregistrées')
            await pg.screenshot(path=str(OUT / 'edt-fusion.png'), full_page=True)
            # modifier seulement le jeudi : horaires et nom
            await B(2, 'Lecture offerte').click(); await pg.wait_for_timeout(300)
            for d in ['2', '5']: await pg.click(f'#dlg .jour[data-d="{d}"]')
            await pg.check('input[name=edt-portee][value=jours]')
            await pg.fill('#dlg [data-c=moment]', 'Chorale'); await pg.fill('#dlg [data-c=fin]', '11:40'); await pg.click('[data-act=edt-save]'); await pg.wait_for_timeout(800)
            ms = modeles(await pg.evaluate(JOURNAUX))
            check('modele-4' in ms and any(c['moment'] == 'Chorale' and c['fin'] == '11:40' for c in ms['modele-4']['creneaux']), 'jeudi seul modifié : nom et horaires')
            check(not any(c['moment'] == 'Chorale' for c in ms['modele']['creneaux']) and await B(2, 'Lecture offerte').count() == 1 and await B(5, 'Lecture offerte').count() == 1, 'mardi et vendredi inchangés')
            # ajouter un créneau au vendredi, puis le supprimer
            await pg.click('.edt-dh [data-act=edt-new][data-wd="5"]'); await pg.wait_for_timeout(300)
            await pg.fill('#dlg [data-c=debut]', '11:30'); await pg.fill('#dlg [data-c=fin]', '11:20'); await pg.click('[data-act=edt-save]'); await pg.wait_for_timeout(200)
            check(await pg.locator('#dlg[open]').count() == 1, 'horaires dans le désordre : refusé')
            await pg.fill('#dlg [data-c=fin]', '11:45'); await pg.fill('#dlg [data-c=moment]', 'Conseil des élèves'); await pg.click('[data-act=edt-save]'); await pg.wait_for_timeout(800)
            check(await B(5, 'Conseil des élèves').count() == 1 and await pg.locator('.edt-b:has-text("Conseil des élèves")').count() == 1, 'créneau ajouté au vendredi seulement')
            await B(5, 'Conseil des élèves').click(); await pg.wait_for_timeout(300); await pg.click('[data-act=edt-del]'); await pg.wait_for_timeout(800)
            check(await pg.locator('.edt-b:has-text("Conseil des élèves")').count() == 0, 'créneau supprimé')

            # impression
            await pg.click('[data-act=edt-print]'); await pg.wait_for_timeout(200)
            check(await pg.locator('#print-root .edt-dh').count() == 4 and await pg.locator('#print-root .edt-vol').count() == 0, 'impression : la semaine, sans les volumes horaires')
            check('Prévoir les barquettes' in (await pg.locator('#print-root').text_content()), 'impression : commentaires compris')
            if CHROMIUM:
                pdf = await pg.pdf(path=str(OUT / 'emploi-du-temps.pdf'), prefer_css_page_size=True, print_background=True)
                import re as _re
                n = len(_re.findall(rb'/Type\s*/Page[^s]', pdf)); check(n == 1, f'le PDF tient sur une page ({n})')

            # retour à la journée commune
            await pg.goto('about:blank'); await pg.goto(URL + '#edt'); await pg.wait_for_timeout(900)
            for d in '145': await pg.click(f'[data-act=edt-drop][data-wd="{d}"]'); await pg.wait_for_timeout(700)
            check(await pg.locator('.edt-badge.own').count() == 0 and not any(j['id'] == 'modele-1' for j in await pg.evaluate(JOURNAUX)), 'Revenir à la commune : journée du lundi supprimée')
            check(not errs, 'aucune erreur JavaScript : ' + ' | '.join(errs))
            await b.close()
    finally:
        srv.terminate()

asyncio.run(main())
