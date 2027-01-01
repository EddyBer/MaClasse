"""Emploi du temps : domaines et sous-domaines communs à tous les niveaux, complétés niveau par niveau,
et impression qui tient sur une page, en paysage comme en portrait."""
import asyncio, re
from playwright.async_api import async_playwright
from common import *
from donnees import CLASSE

JOURNAUX = "new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction('journaux').objectStore('journaux').getAll();t.onsuccess=()=>{q.result.close();r(t.result)}}})"
# ancienne forme : domaines par niveau, et un reste de domaine commun (seulement une devinette)
ANCIEN = """async()=>{const db=await new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result)});
 const st=db.transaction('journaux','readwrite').objectStore('journaux');const m=await new Promise(r=>{const q=st.get('modele');q.onsuccess=()=>r(q.result)});
 const c=m.creneaux.find(x=>x.debut==='09:20');c.commun=false;c.domaines=['evar'];c.cells.PS={...c.cells.PS,domaines:['maths']};c.cells.MS={...c.cells.MS,domaine:'arts'};
 await new Promise(r=>{const q=st.put(m);q.onsuccess=r});db.close()}"""
# emploi du temps très rempli, pour l'impression
REMPLI = """async()=>{const db=await new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result)});
 const st=db.transaction('journaux','readwrite').objectStore('journaux');const m=await new Promise(r=>{const q=st.get('modele');q.onsuccess=()=>r(q.result)});
 for(const c of m.creneaux){if(/cr.ation/.test(c.moment))continue;for(const k of ['commun','PS','MS','GS'])c.cells[k]={...(c.cells[k]||{ateliers:[]}),note:'Prévoir les barquettes, installer la table près de la fenêtre.',modalites:['dirige','atsem']}}
 await new Promise(r=>{const q=st.put(m);q.onsuccess=r});db.close()}"""

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p, 1366, 900)
            await pg.goto(URL); await pg.wait_for_timeout(1000)
            await pg.evaluate(CLASSE); await pg.evaluate(ANCIEN)
            async def aller(h): await pg.goto('about:blank'); await pg.goto(URL + h); await pg.wait_for_timeout(900)
            await aller('#edt')
            B = lambda t, wd=1: pg.locator(f'.edt-b[data-wd="{wd}"]:has-text("{t}")').first
            async def ouvrir(t): await B(t).click(); await pg.wait_for_timeout(300)
            async def garder(): await pg.click('[data-act=edt-save]'); await pg.wait_for_timeout(700)
            dm = lambda k: pg.locator(f'#dlg .edt-dm[data-dm={k}]')
            async def creneau(debut): return next(c for j in await pg.evaluate(JOURNAUX) if j['id'] == 'modele' for c in j['creneaux'] if c['debut'] == debut)

            t = await B('09:20 –').inner_text()
            check('mathématiques' in t and 'artistiques' in t and 'Pour tous' not in t, 'ancien créneau par niveau : affiché comme avant')

            # ---- activité commune : 3 sous-domaines pour tous, et d'autres pour les GS ----
            await ouvrir('Lecture offerte')
            check(await dm('tous').locator('.sd').count() == 0, 'les sous-domaines attendent le choix d’un domaine')
            await dm('tous').locator('.dom[data-k=langage]').click()
            sd = await dm('tous').locator('.sd').all_inner_texts(); check(len(sd) == 3, f'sous-domaines officiels du langage ({len(sd)})')
            for x in sd[:2]: await dm('tous').locator(f'.sd:text-is("{x}")').click()
            await pg.click('#dlg .edt-plus[data-plus=GS] summary')
            g = dm('GS'); check(await g.locator('.dom[data-k=langage]').is_disabled() and await g.locator(f'.sd:text-is("{sd[0]}")').is_disabled(), 'GS : ce qui est commun est déjà coché, non modifiable')
            await g.locator(f'.sd:text-is("{sd[2]}")').click(); await g.locator('.dom[data-k=maths]').click()
            gm = (await g.locator('.sd[data-k=maths]').all_inner_texts())[0]; await g.locator(f'.sd:text-is("{gm}")').click()
            check(await pg.inner_text('#dlg .edt-plus[data-plus=GS] .sd-n') == '3' and await pg.locator('#dlg .edt-plus[data-plus=PS] .sd-n:not([hidden])').count() == 0, 'compteur : 3 ajouts pour les GS, aucun pour les PS')
            await pg.locator('#dlg .edt-tous').scroll_into_view_if_needed(); await pg.screenshot(path=str(OUT / 'edt-sous-dialogue.png'))
            await garder()
            c = await creneau('11:15')
            check(c['domaines'] == ['langage'] and c['sousDomaines'] == {'langage': sd[:2]}, 'enregistré : domaine et sous-domaines communs')
            check(c['plus'] == {'GS': {'domaines': ['maths'], 'sousDomaines': {'langage': [sd[2]], 'maths': [gm]}}}, 'enregistré : ajouts des GS seulement')
            t = await B('Lecture offerte').inner_text()
            check(f'Sous-domaines : {sd[0]}, {sd[1]}' in t and 'GS en plus, domaine : ' in t and sd[2] in t and 'PS en plus' not in t, 'case : la liste commune, puis « GS en plus »')
            v = {r.split('\t')[0]: r.split('\t')[1:] for r in (await pg.inner_text('.edt-vol')).split('\n')}
            m = next(x for k, x in v.items() if 'math' in k.lower())
            check(m[2] != m[1], f'volumes : les maths ajoutées ne comptent que pour les GS ({m})')

            # ---- une activité par niveau : commun + ajouts ----
            await ouvrir('09:20 –')
            check(await dm('PS').locator('.dom[data-k=maths]').get_attribute('aria-pressed') == 'true' and await dm('tous').locator('[aria-pressed=true]').count() == 0, 'ancien créneau : chaque niveau retrouve son domaine')
            await dm('tous').locator('.dom[data-k=monde]').click(); await dm('GS').locator('.dom[data-k=langage]').click(); await dm('GS').locator(f'.sd:text-is("{sd[2]}")').click()
            await garder(); c = await creneau('09:20')
            check(c['tous'] == {'domaines': ['monde']} and c['cells']['PS']['domaines'] == ['maths'] and c['cells']['MS']['domaines'] == ['arts'] and c['cells']['GS']['sousDomaines'] == {'langage': [sd[2]]}, 'par niveau : commun rangé à part, chaque niveau garde le sien')
            t = await B('09:20 –').inner_text(); check(t.count('Pour tous, domaine') == 1 and t.count('En plus, domaine') == 3 and 'affective' not in t, 'case : le commun écrit une seule fois')
            # passer à « tous ensemble » et revenir ne perd rien
            await ouvrir('09:20 –')
            await pg.click('#dlg [data-commun]'); await pg.wait_for_timeout(200)
            check(await dm('MS').locator('.dom[data-k=arts]').get_attribute('aria-pressed') == 'true' and await dm('tous').locator('.dom[data-k=monde]').get_attribute('aria-pressed') == 'true', '« Tous ensemble » : les choix suivent')
            await pg.click('#dlg [data-commun]'); await garder()
            c.pop('domaines', None); check(await creneau('09:20') == c, 'aller-retour « tous ensemble » : rien de changé')

            # retirer un domaine commun retire ses sous-domaines
            await ouvrir('Regroupement'); await dm('tous').locator('.dom[data-k=langage]').click(); await dm('tous').locator('.sd').first.click(); await dm('tous').locator('.dom[data-k=langage]').click(); await dm('tous').locator('.dom[data-k=vie]').click(); await garder()
            c = await creneau('08:50'); check(c['domaines'] == ['vie'] and 'sousDomaines' not in c, 'domaine retiré : ses sous-domaines aussi')

            # renommer un sous-domaine dans les réglages
            await aller('#reglages')
            dom = pg.locator('.sd-reg').first; await dom.evaluate('e=>{let p=e;while(p){if(p.tagName==="DETAILS")p.open=true;p=p.parentElement}}')
            ta = dom.locator('textarea'); await ta.fill((await ta.input_value()).replace(sd[2], 'Écrire en GS')); await ta.blur(); await pg.wait_for_timeout(1200)
            c1, c2 = await creneau('11:15'), await creneau('09:20')
            check(c1['plus']['GS']['sousDomaines']['langage'] == ['Écrire en GS'] and c2['cells']['GS']['sousDomaines']['langage'] == ['Écrire en GS'], 'sous-domaine renommé dans les réglages : renommé dans l’emploi du temps')

            # nouveau cahier, fusion
            await aller('#edt'); await pg.click('[data-act=edt-fuse]'); await pg.wait_for_timeout(700)
            check(await pg.locator('.edt-b[data-jours="1 2 4 5"]:has-text("Lecture offerte"):has-text("GS en plus, domaine")').count() == 1, 'fusion : les ajouts font partie du contenu')
            check(await pg.evaluate("[...document.querySelectorAll('.edt-b,.edt-l')].every(e=>e.scrollHeight<=e.clientHeight+2&&e.scrollWidth<=e.clientWidth+2)"), 'aucun texte coupé à l’écran')
            await pg.screenshot(path=str(OUT / 'edt-sous-grille.png'), full_page=True)

            # ---- impression : largeur de la feuille, paysage (1009 px) et portrait (680 px), cases fusionnées ou non ----
            await pg.evaluate(REMPLI)
            for nom in ['fusionnees', 'separees']:
                await aller('#edt')
                if nom == 'separees': await pg.click('[data-act=edt-unfuse]'); await pg.wait_for_timeout(700)
                await pg.evaluate("window.print=()=>{}"); await pg.click('[data-act=edt-print]'); await pg.wait_for_timeout(300); await pg.emulate_media(media='print')
                for f, w, h in [('paysage', 1009, 688), ('portrait', 680, 1016), ('petite marge', 760, 1060)]:
                    r = await pg.evaluate("""w=>{const r=document.querySelector('#print-root');r.style.width=w+'px';const b=r.getBoundingClientRect();
                      const el=[...r.querySelectorAll('.edt-pr *')];return {droite:Math.max(...el.map(e=>e.getBoundingClientRect().right))-b.left,haut:b.height,coupe:[...r.querySelectorAll('.edt-b,.edt-l')].filter(e=>e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2).length,px:parseFloat(getComputedStyle(r.querySelector('.edt-tx')).fontSize)}}""", w)
                    check(r['droite'] <= w + 1 and r['haut'] <= h and not r['coupe'], f'{nom}, {f} : tient sur la feuille, rien de coupé ({r})')
                await pg.evaluate("document.querySelector('#print-root').style.width=''"); await pg.emulate_media(media='null')
                if CHROMIUM:
                    html = await pg.evaluate("document.querySelector('#print-root').innerHTML")
                    for f in ['landscape', 'portrait']:
                        await pg.evaluate("h=>{document.querySelector('#print-root').innerHTML=h}", html)
                        await pg.add_style_tag(content='@media print{@page{size:A4 %s;margin:14mm 15mm}}' % f)
                        pdf = await pg.pdf(path=str(OUT / f'edt-{nom}-{f}.pdf'), prefer_css_page_size=True, print_background=True)
                        n = len(re.findall(rb'/Type\s*/Page[^s]', pdf)); check(n == 1, f'PDF {nom} {f} : une page ({n})')
            # téléphone
            await pg.set_viewport_size({'width': 390, 'height': 800}); await aller('#edt'); await ouvrir('Lecture offerte')
            check(await pg.evaluate("document.querySelector('#dlg .dlg-body').scrollWidth<=document.querySelector('#dlg .dlg-body').clientWidth+1"), 'fenêtre utilisable sur un petit écran')
            check(not errs, 'aucune erreur JavaScript : ' + ' | '.join(errs))
            await b.close()
    finally:
        srv.terminate()

asyncio.run(main())
