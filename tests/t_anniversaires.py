"""Dates de naissance (saisie, liste collée) et anniversaires sur la page d'accueil.
L'horloge est fixée au lundi 14 décembre 2026, veille des vacances de Noël (zone B) la semaine suivante."""
import asyncio, datetime
from playwright.async_api import async_playwright
from common import *

ELEVES = """async()=>{const db=await new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result)});
 const E=(id,prenom,niveau,naissance)=>({id,prenom,nom:'',niveau,photo:null,sel:true,naissance});
 const list=[E('a','Léa','PS','2022-12-14'),E('b','Noah','MS','2021-12-19'),E('c','Inès','PS','2022-12-25'),E('d','Jules','GS','2021-01-20'),E('e','Rose','GS','2020-02-29'),E('f','Timéo','MS','')];
 await new Promise(r=>{const t=db.transaction('meta','readwrite');t.objectStore('meta').put({key:'eleves',list,modifie:Date.now()});t.oncomplete=r});}"""

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p)
            await pg.clock.set_fixed_time(datetime.datetime(2026, 12, 14, 9, 0))
            await pg.goto(URL); await pg.wait_for_timeout(1000); await pg.evaluate(ELEVES)
            await pg.goto('about:blank'); await pg.goto(URL + '#accueil'); await pg.wait_for_timeout(1000)
            txt = await pg.inner_text('.bd-panel')
            print(txt.replace('\n', ' | '))
            check('Aujourd’hui' in txt and 'Léa' in txt and '4 ans' in txt, 'anniversaire du jour : Léa, 4 ans')
            check('Noah' in txt and 'à fêter le ven. 18 déc.' in txt, 'samedi : à fêter le vendredi')
            check('Inès' in txt and txt.index('Inès') > txt.index('Noah'), 'Inès (25 décembre) listée après Noah')
            check('à fêter le ven. 18 déc., avant les vacances' in txt, 'pendant les vacances de Noël : à fêter le dernier jour de classe')
            check('Jules' not in txt, 'Jules (20 janvier) hors des 30 jours')
            check('1 élève sans date de naissance' in txt, 'élève sans date signalé')
            check('Anniversaire aujourd’hui' in await pg.inner_text('.bd-line') or 'aujourd’hui' in await pg.inner_text('.bd-line'), 'rappel dans « Au programme »')
            await pg.screenshot(path=str(OUT / 'anniversaires.png'))
            # saisie de la date dans Élèves et étiquettes
            await pg.click('[data-act=home-eleves]'); await pg.wait_for_timeout(800)
            row = pg.locator('.el-row[data-eid=f]')
            await row.locator('input[data-el=naissance]').fill('2022-06-03'); await pg.wait_for_timeout(700)
            check('4 ans' in await row.locator('.el-nais').inner_text(), 'âge affiché après la saisie')
            stored = await pg.evaluate("new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction('meta').objectStore('meta').get('eleves');t.onsuccess=()=>r(t.result.list.find(e=>e.id==='f').naissance)}})")
            check(stored == '2022-06-03', 'date de naissance enregistrée')
            # liste collée avec des dates
            await pg.click('[data-act=el-add]'); await pg.wait_for_timeout(300)
            area = pg.locator('#dlg textarea').first
            await area.fill('Zoé\tMARTIN\t03/09/2021\tGS\nAdam 2022-01-15 MS'); await pg.wait_for_timeout(300)
            await pg.locator('#dlg .btn.primary').last.click(); await pg.wait_for_timeout(700)
            lst = await pg.evaluate("new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction('meta').objectStore('meta').get('eleves');t.onsuccess=()=>r(t.result.list.map(e=>[e.prenom,e.nom,e.niveau,e.naissance]))}})")
            check(['Zoé', 'Martin', 'GS', '2021-09-03'] in lst and ['Adam', '', 'MS', '2022-01-15'] in lst, f'liste collée : dates reconnues {lst[-2:]}')
            # 29 février un 28 février
            await pg.clock.set_fixed_time(datetime.datetime(2027, 2, 15, 9, 0))
            await pg.goto(URL + '#accueil'); await pg.wait_for_timeout(800)
            t2 = await pg.inner_text('.bd-panel')
            check('Rose' in t2 and 'Dim. 28 févr.' in t2 or ('Rose' in t2 and '28 févr' in t2), 'né un 29 février : fêté le 28 les autres années')
            check(not errs, 'aucune erreur JavaScript : ' + '; '.join(errs))
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
