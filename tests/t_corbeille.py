"""Corbeille : chaque suppression y passe, se restaure avec ses liens et son fichier, et s'efface au bout de 30 jours ;
elle suit d'un appareil à l'autre par OneDrive (simulé)."""
import asyncio, datetime, json
from playwright.async_api import async_playwright
from common import *
from donnees import CLASSE, PLANIF
import t_onedrive_direct as OD

TOUT = "s=>new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction(s).objectStore(s).getAll();t.onsuccess=()=>{q.result.close();r(t.result)}}})"
CLES = "new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction('files').objectStore('files').getAllKeys();t.onsuccess=()=>{q.result.close();r(t.result)}}})"
SEQ = """async()=>{const db=await new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result)});await new Promise(r=>{const t=db.transaction(['sequences','dossiers','documents'],'readwrite');
 t.objectStore('sequences').put({id:'sq1',titre:'Ma séquence',commentaire:'',domaine:'',niveaux:[],annees:[],periodes:[],seances:[{id:'s1',titre:'S1',commentaire:'',ateliers:[{id:'e1',atelierId:'a1',niveau:'PS'}]}],createdAt:1,updatedAt:1});
 t.objectStore('dossiers').put({id:'d1',nom:'Anglais',parentId:null,createdAt:1,updatedAt:1});
 t.objectStore('documents').put({id:'doc1',kind:'lien',titre:'Un site',url:'https://example.org',dossierId:'d1',tags:[],fileId:null,createdAt:1,updatedAt:1});t.oncomplete=r});db.close()}"""

async def importer(pg):
    await pg.goto(URL + '#ateliers'); await pg.wait_for_timeout(600)
    async with pg.expect_file_chooser() as fc: await pg.click('[data-act=pick]')
    await (await fc.value).set_files(str(FIX / 'MS_boite_a_compter_maths.pdf')); await pg.wait_for_timeout(3000)
    await pg.goto('about:blank')

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p, 1180, 820)
            await pg.clock.install(time=datetime.datetime(2026, 12, 8, 9, 0))
            await pg.goto(URL); await pg.wait_for_timeout(1000); await pg.evaluate(CLASSE); await pg.evaluate(PLANIF); await pg.evaluate(SEQ)
            async def va(h): await pg.goto('about:blank'); await pg.goto(URL + h); await pg.wait_for_timeout(900)
            tout = lambda s: pg.evaluate(TOUT, s)
            async def restaurer(t): await va('#corbeille'); await pg.locator('.corb li').filter(has_text=t).locator('[data-act=co-rest]').click(); await pg.wait_for_timeout(700)
            await va('#accueil')
            # atelier utilisé partout : retiré, puis restauré avec ses liens
            av = json.dumps([sorted(json.dumps(x.get('creneaux')) for x in await tout('journaux') if x['id'] == 'jx1'), [x['cells'] for x in await tout('plannings')], [x['seances'] for x in await tout('sequences')]], sort_keys=True)
            await va('#ateliers'); await pg.click('.tile[data-id=a1]'); await pg.wait_for_timeout(500); await pg.click('[data-act=ad-delete]'); await pg.wait_for_timeout(900)
            check(not any(x['id'] == 'a1' for x in await tout('ateliers')) and '"a1"' not in json.dumps(await tout('sequences')), 'atelier supprimé, et retiré des séquences')
            check(await pg.inner_text('#corb-link') == 'Corbeille (1)', 'menu : Corbeille (1)')
            await restaurer('Pâte à modeler')
            ap = json.dumps([sorted(json.dumps(x.get('creneaux')) for x in await tout('journaux') if x['id'] == 'jx1'), [x['cells'] for x in await tout('plannings')], [x['seances'] for x in await tout('sequences')]], sort_keys=True)
            tri = lambda t: sorted(t)
            check(any(x['id'] == 'a1' for x in await tout('ateliers')) and tri(av) == tri(ap), 'restauré, de retour dans le cahier, la planification et la séquence')
            check(len(await tout('corbeille')) == 0, 'sorti de la corbeille')
            # cahier, séquence, planification, dossier
            await va('#journaux/jx1'); await pg.click('[data-act=j-del]'); await pg.wait_for_timeout(600)
            await va('#sequences/sq1'); await pg.click('[data-act=sq-del]'); await pg.wait_for_timeout(600)
            await va('#planification/plx'); await pg.click('[data-act=pl-del]'); await pg.wait_for_timeout(600)
            await va('#documentation/d1'); await pg.locator('[data-act=dc-folder-del]').first.click(); await pg.wait_for_timeout(600)
            check(not await tout('dossiers') and not await tout('documents') and len(await tout('corbeille')) == 4, 'cahier, séquence, planification et dossier à la corbeille')
            await va('#corbeille'); await pg.screenshot(path=str(OUT / 'corbeille.png'))
            check('encore 30 jours' in await pg.inner_text('.corb'), 'temps restant affiché')
            for t in ['Anglais', 'Ma séquence', 'Semaine du', 'Cahier journal']: await restaurer(t)
            check([len(await tout(s)) for s in ['dossiers', 'documents', 'sequences', 'plannings', 'corbeille']] == [1, 1, 1, 1, 0] and any(x['id'] == 'jx1' for x in await tout('journaux')), 'tout est restauré')
            # planification déjà refaite : refus clair
            await va('#planification/plx'); await pg.click('[data-act=pl-del]'); await pg.wait_for_timeout(600)
            await pg.evaluate("async()=>{const db=await new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result)});await new Promise(r=>{const t=db.transaction('plannings','readwrite');t.objectStore('plannings').put({id:'autre',lundi:'2026-12-07',titre:'',jours:[1],tranches:[],cells:{},createdAt:1,updatedAt:1});t.oncomplete=r});db.close()}")
            await restaurer('Semaine du'); check('déjà une planification' in await pg.inner_text('#toast') and len(await tout('corbeille')) == 1, 'semaine déjà planifiée : rien n’est écrasé')
            # fichier joint : gardé dans la corbeille, effacé avec elle au bout de 30 jours
            await importer(pg); await va('#ateliers'); a = next(x for x in await tout('ateliers') if x.get('fileId')); n = len(await pg.evaluate(CLES))
            await pg.locator(f'.tile[data-id="{a["id"]}"]').click(); await pg.wait_for_timeout(600); await pg.click('[data-act=ad-delete]'); await pg.wait_for_timeout(800)
            check(len(await pg.evaluate(CLES)) == n, 'le fichier joint est gardé'); await pg.clock.set_fixed_time(datetime.datetime(2027, 1, 6, 9, 0)); await va('#corbeille')
            check(len(await tout('corbeille')) == 2, '29 jours plus tard : toujours là'); await pg.clock.set_fixed_time(datetime.datetime(2027, 1, 8, 9, 0)); await va('#corbeille')
            check(len(await tout('corbeille')) == 0 and len(await pg.evaluate(CLES)) == n - 1, 'après 30 jours : effacé, avec son fichier')
            check(not errs, 'aucune erreur JavaScript : ' + ' | '.join(errs)); await b.close()

            # deux appareils sur le même OneDrive
            b = await lancer(p); OD.mkdirs('Ma classe')
            async def relier(pg, graine):
                await pg.goto(URL); await pg.wait_for_timeout(900)
                if graine: await importer(pg)
                await pg.goto(URL + '#reglages'); await pg.wait_for_timeout(900); await pg.click('[data-act=g-login]'); await pg.wait_for_selector('[data-gp-in]', timeout=9000)
                await pg.click('[data-gp-in="Ma classe"]'); await pg.wait_for_timeout(500); await pg.click('[data-act=gp-ok]'); await pg.wait_for_timeout(1500)
                r = pg.locator('#dlg2[open] [data-v=fusion], #dlg2[open] .btn.primary')
                if await r.count(): await r.first.click()
                await pg.wait_for_timeout(5000)
            async def synchro(*pages):
                for _ in range(2):
                    for q in pages: await q.goto('about:blank'); await q.goto(URL + '#corbeille'); await q.wait_for_timeout(3200)
            c1, A, e1 = await OD.ctx(b); await relier(A, True)
            c2, B, e2 = await OD.ctx(b); await relier(B, False)
            T = lambda q, s: q.evaluate(TOUT, s)
            at = next(x for x in await T(B, 'ateliers') if x.get('fileId')); check(at['fileId'] in await B.evaluate(CLES), 'appareil 2 : atelier et fichier reçus')
            await A.goto('about:blank'); await A.goto(URL + '#ateliers'); await A.wait_for_timeout(900); await A.locator(f'.tile[data-id="{at["id"]}"]').click(); await A.wait_for_timeout(500)
            A.on('dialog', lambda d: asyncio.ensure_future(d.accept())); await A.click('[data-act=ad-delete]'); await A.wait_for_timeout(6000); await synchro(A, B)
            check(not any(x['id'] == at['id'] for x in await T(B, 'ateliers')) and len(await T(B, 'corbeille')) == 1, 'supprimé sur l’appareil 1 : dans la corbeille de l’appareil 2')
            fich = [k for k in OD.DRIVE if k.endswith('.pdf')]; check(len(fich) == 1 and '/corbeille/' in fich[0], f'OneDrive : fichier rangé dans « Corbeille » ({fich})')
            idx = json.loads(next(v['data'] for k, v in OD.DRIVE.items() if k.endswith('index.json')))
            check(not any(k.startswith('corbeille/') for k in idx['items']) and len(idx['corbeille']) == 1, 'une ancienne version de l’application ne voit pas la corbeille, donc pas d’erreur')
            check(at['fileId'] in await B.evaluate(CLES), 'appareil 2 : le fichier est toujours là')
            await B.click('[data-act=co-rest]'); await B.wait_for_timeout(6000); await synchro(B, A)
            for q, n in ((B, '2'), (A, '1')): check(any(x['id'] == at['id'] for x in await T(q, 'ateliers')) and at['fileId'] in await q.evaluate(CLES) and not await T(q, 'corbeille'), f'restauré sur l’appareil 2 : appareil {n} à jour, avec le fichier')
            fich = [k for k in OD.DRIVE if k.endswith('.pdf')]; check(len(fich) == 1 and '/ateliers/' in fich[0], f'OneDrive : fichier revenu dans « Ateliers » ({fich})')
            await b.close()
    finally: srv.terminate()

asyncio.run(main())
