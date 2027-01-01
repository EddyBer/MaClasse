"""Nouvelle année scolaire : préparation, passage à la rentrée, retour en arrière. Seuls les élèves, le plan de classe
et le calendrier changent ; puis la même chose avec deux appareils reliés à OneDrive (simulé)."""
import asyncio, datetime, json
from playwright.async_api import async_playwright
from common import *
from donnees import CLASSE, PLANIF, SEED_ELEVES
import t_onedrive_direct as OD

KIDS = [('Léa', 'PS'), ('Noah', 'PS'), ('Inès', 'PS'), ('Sacha', 'MS'), ('Zoé', 'MS'), ('Emma', 'GS'), ('Noé', 'GS')]   # k0 à k6
STORES = ['ateliers', 'journaux', 'rotations', 'plannings', 'dossiers', 'documents', 'sequences', 'planches', 'programmations', 'progressions', 'materiels']
LIRE = """async()=>{const db=await new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result)});const o={};
 for(const s of [...db.objectStoreNames].filter(x=>x!=='files'))o[s]=await new Promise(r=>{const q=db.transaction(s).objectStore(s).getAll();q.onsuccess=()=>r(q.result)});db.close();
 o.eleves=(o.meta.find(x=>x.key==='eleves')||{}).list||[];o.settings=o.meta.find(x=>x.key==='settings');return o}"""
# photo et naissance pour tous, un plan avec une table et trois élèves, et de quoi vérifier que rien d'autre ne bouge
PLUS = """async()=>{const db=await new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result)});
 const el=await new Promise(r=>{const q=db.transaction('meta').objectStore('meta').get('eleves');q.onsuccess=()=>r(q.result)});
 el.list.forEach((e,i)=>{e.naissance='2022-03-1'+i;e.photo='data:image/gif;base64,R0lGODlhAQABAAAAACwAAAAAAQABAAA='});
 const t=db.transaction(['meta','plans','sequences','planches','materiels','programmations'],'readwrite');const u={createdAt:1,updatedAt:1};t.objectStore('meta').put(el);
 t.objectStore('plans').put({id:'p1',nom:'Ma classe',anneeId:'an1',w:900,h:700,grille:true,aimant:true,taille:22,elements:[{id:'t1',k:'table',x:100,y:100,w:120,h:60,rot:0,c:'#F1DFC4',label:''}],eleves:[{id:'k0',x:120,y:90,parent:'t1'},{id:'k3',x:180,y:90,parent:'t1'},{id:'k5',x:150,y:180,parent:'t1'}],...u});
 t.objectStore('sequences').put({id:'sq1',titre:'Séq',commentaire:'',domaine:'',niveaux:['PS'],annees:['an1'],periodes:['P2'],seances:[],...u});
 t.objectStore('planches').put({id:'pc1',nom:'Casiers',options:{},eleveIds:['k0','k5'],...u});
 t.objectStore('materiels').put({id:'mat-2026-12-07',coches:{x:1},extras:[],...u});
 await new Promise(r=>t.oncomplete=r);db.close()}"""
niv = lambda d: {e['prenom']: e['niveau'] for e in d['eleves']}
autres = lambda d: json.dumps({s: sorted(d[s], key=lambda x: x['id']) for s in STORES}, sort_keys=True)
ATTENDU = {'Léa': 'MS', 'Noah': 'MS', 'Inès': 'PS', 'Sacha': 'GS', 'Zoé': 'GS', 'Tom': 'PS', 'Jade': 'MS'}

async def semer(pg):
    await pg.goto(URL); await pg.wait_for_timeout(900); await pg.evaluate(CLASSE); await pg.evaluate(PLANIF); await pg.evaluate(SEED_ELEVES, KIDS); await pg.evaluate(PLUS)
async def va(pg, h, t=900): await pg.goto('about:blank'); await pg.goto(URL + h); await pg.wait_for_timeout(t)
async def preparer(pg):
    await pg.select_option('[data-ps-el=k2]', 'PS')                       # Inès reste en PS
    await pg.fill('#ps-txt', 'Tom 12/03/2024\nJade MS'); await pg.click('[data-act=ps-nv-add]'); await pg.wait_for_timeout(200)

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p, 1180, 820)
            await pg.clock.install(time=datetime.datetime(2027, 6, 15, 9, 0)); await semer(pg)
            await va(pg, '#accueil'); d0 = await pg.evaluate(LIRE); an1 = d0['settings']['annees'][0]['id']

            # ---- préparation en juin ----
            await va(pg, '#reglages'); await pg.click('#annees-sec a[href="#annee"]'); await pg.wait_for_timeout(400)
            t = await pg.inner_text('#main') if await pg.locator('#main').count() else await pg.inner_text('body')
            check('2027-2028' in t and 'Vacances de la Toussaint du 23 octobre' in t and 'Vacances d’hiver du 5 février' in t, 'année suivante proposée, avec les vacances officielles de la zone B')
            await pg.select_option('[data-ps=zone]', 'A'); await pg.wait_for_timeout(200); check('Vacances d’hiver du 19 février' in await pg.inner_text('.ps-vac'), 'zone A : autres dates'); await pg.select_option('[data-ps=zone]', 'B'); await pg.wait_for_timeout(200)
            v = {k: await pg.input_value(f'[data-ps-el={k}]') for k in ['k0', 'k3', 'k5']}; check(v == {'k0': 'MS', 'k3': 'GS', 'k5': 'part'}, 'PS → MS, MS → GS, GS → quitte la classe')
            await preparer(pg); r = await pg.inner_text('#ps-resume')
            check('2 élèves (dont 1 nouveau)' in r and 'Quittent la classe : 2 (Emma, Noé)' in r, 'résumé à jour'); await pg.screenshot(path=str(OUT / 'nouvelle-annee.png'), full_page=True)
            check((await pg.evaluate(LIRE))['settings'].get('passage') is None, 'rien n’est enregistré avant la validation')
            await pg.click('[data-act=ps-ok]'); await pg.wait_for_timeout(700)
            d = await pg.evaluate(LIRE); check(niv(d) == niv(d0) and d['plans'] == d0['plans'] and autres(d) == autres(d0), 'préparé : la classe actuelle n’a pas bougé')
            check(len(d['settings']['annees']) == len(d0['settings']['annees']) + 1 and d['settings']['annees'][0] == d0['settings']['annees'][0], 'l’année 2027-2028 est dans le calendrier, l’actuelle est inchangée')
            await pg.clock.set_fixed_time(datetime.datetime(2027, 8, 31, 9, 0)); await va(pg, '#accueil'); check(niv(await pg.evaluate(LIRE)) == niv(d0), 'le 31 août : toujours l’ancienne classe')

            # ---- le jour de la rentrée ----
            await pg.clock.set_fixed_time(datetime.datetime(2027, 9, 1, 8, 0)); await va(pg, '#accueil', 1500)
            d = await pg.evaluate(LIRE); check(niv(d) == ATTENDU, f'1er septembre : nouvelle classe en place toute seule ({niv(d)})')
            check('est en place' in await pg.inner_text('.ps-info'), 'page d’accueil : annoncé')
            check(all(e.get('photo') and e.get('naissance') for e in d['eleves'] if e['prenom'] in ('Léa', 'Sacha')) and next(e for e in d['eleves'] if e['prenom'] == 'Tom')['naissance'] == '2024-03-12', 'photos et dates de naissance conservées')
            c = d['settings']['classes'][0]; check({e['prenom']: e['niveau'] for e in c['eleves']} == niv(d0) and [e['prenom'] for e in c['eleves'] if e.get('parti')] == ['Emma', 'Noé'], 'ancienne liste archivée avec son année')
            check('photo' not in json.dumps(c) and 'naissance' not in json.dumps(c), 'élèves partis : ni photo ni date de naissance dans l’archive')
            check(autres(d) == autres(d0), 'cahiers, emploi du temps, ateliers, séquences, planifications… strictement identiques')
            pv = {x['id']: x for x in d['plans']}; n = next(x for x in d['plans'] if x['id'] != 'p1')
            check(len(pv) == 2 and pv['p1']['classe'] == c['id'] and len(pv['p1']['eleves']) == 3 and n['elements'] == pv['p1']['elements'] and [s['id'] for s in n['eleves']] == ['k0', 'k3'], 'plan : l’ancien archivé entier, le nouveau avec les meubles et les élèves qui restent')
            await va(pg, '#plan'); s = await pg.text_content('#pl-svg'); check('Léa' in s and 'Emma' not in s, 'plan affiché : celui de la nouvelle classe')
            await va(pg, '#plan/p1'); s = await pg.text_content('#pl-svg'); check('Emma' in s and 'Plan archivé' in await pg.inner_text('#pl-kids'), 'plan archivé : les élèves partis y sont encore')
            await va(pg, '#annee'); await pg.click('.ps-old summary'); check('Emma' in await pg.inner_text('.ps-old') and '(parti)' in await pg.inner_text('.ps-old'), 'ancienne classe consultable')
            await va(pg, '#accueil', 1500); check(niv(await pg.evaluate(LIRE)) == ATTENDU, 'rouvrir l’application ne refait pas le passage')

            # ---- retour en arrière ----
            await va(pg, '#annee'); await pg.click('[data-act=ps-undo]'); await pg.wait_for_timeout(900); d = await pg.evaluate(LIRE)
            tri = lambda l: sorted(l, key=lambda e: e['id'])
            check(tri(d['eleves']) == tri(d0['eleves']) and [x['id'] for x in d['plans']] == ['p1'] and 'classe' not in d['plans'][0] and not d['settings']['classes'] and autres(d) == autres(d0), 'annulé : élèves (photos comprises), niveaux et plan comme avant')
            check(sorted(x['type'] for x in d['corbeille']) == ['Plan de classe', 'Élèves'], 'les nouveaux élèves et le nouveau plan sont dans la corbeille')

            # ---- passage immédiat, après la rentrée ----
            await va(pg, '#annee'); check(await pg.input_value('[data-ps=y]') == '2027' and await pg.locator('input[name=ps-quand]').count() == 0, 'juste après la rentrée : l’année qui commence est proposée')
            await pg.uncheck('[data-ps=places]'); await pg.uncheck('[data-ps=effacer]'); await pg.click('[data-act=ps-ok]'); await pg.wait_for_timeout(900); d = await pg.evaluate(LIRE)
            check(niv(d) == {'Léa': 'MS', 'Noah': 'MS', 'Inès': 'MS', 'Sacha': 'GS', 'Zoé': 'GS'} and next(x for x in d['plans'] if x['id'] != 'p1')['eleves'] == [], 'passage immédiat, places vides')
            check([bool(e.get('photo')) for e in d['settings']['classes'][0]['eleves'] if e.get('parti')] == [True, True], 'case décochée : photos des élèves partis gardées')
            await pg.click('.ps-old summary'); await pg.click('[data-act=ps-old-del]'); await pg.wait_for_timeout(500); await va(pg, '#corbeille'); await pg.locator('.corb li').filter(has_text='Ancienne classe').locator('[data-act=co-rest]').click(); await pg.wait_for_timeout(600)
            check(len((await pg.evaluate(LIRE))['settings']['classes']) == 1, 'ancienne classe : corbeille puis restauration')
            await pg.set_viewport_size({'width': 390, 'height': 800}); await va(pg, '#annee'); trop = await pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1?[]:[document.documentElement.scrollWidth,...[...document.querySelectorAll('main *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.tagName+'.'+e.className+' '+Math.round(e.getBoundingClientRect().right))].slice(0,12)")
            check(not trop, f'utilisable sur un petit écran {trop or ""}')
            check(not errs, 'aucune erreur JavaScript : ' + ' | '.join(errs)); await b.close()

            # ---- deux appareils : préparé sur l'ordinateur, la rentrée arrive sur l'iPad ----
            b = await lancer(p); OD.mkdirs('Ma classe')
            async def relier(x):
                await va(x, '#reglages'); await x.click('[data-act=g-login]'); await x.wait_for_selector('[data-gp-in]', timeout=9000); await x.click('[data-gp-in="Ma classe"]'); await x.wait_for_timeout(500); await x.click('[data-act=gp-ok]'); await x.wait_for_timeout(1500)
                q = x.locator('#dlg2[open] .btn.primary')
                if await q.count(): await q.first.click()
                await x.wait_for_timeout(5000)
            c1, X, e1 = await OD.ctx(b); c2, Y, e2 = await OD.ctx(b, True)
            for x in (X, Y): await x.clock.set_fixed_time(datetime.datetime(2027, 6, 15, 9, 0))
            await semer(X); await relier(X); await Y.goto(URL); await Y.wait_for_timeout(900); await relier(Y)
            dx = await X.evaluate(LIRE); check(niv(await Y.evaluate(LIRE)) == niv(dx), 'deux appareils : même classe au départ')
            await va(X, '#annee'); await preparer(X); await X.click('[data-act=ps-ok]'); await X.wait_for_timeout(5500)
            for x in (X, Y): await x.clock.set_fixed_time(datetime.datetime(2027, 9, 1, 8, 0))
            await va(Y, '#accueil', 7000); dy = await Y.evaluate(LIRE); check(niv(dy) == ATTENDU, f'iPad : préparation reçue et appliquée à la rentrée ({niv(dy)})')
            await va(X, '#accueil', 7000); await va(Y, '#accueil', 5000); x1, y1 = await X.evaluate(LIRE), await Y.evaluate(LIRE)
            check(niv(x1) == ATTENDU and niv(y1) == ATTENDU and len(x1['settings']['classes']) == len(y1['settings']['classes']) == 1, 'ordinateur : même classe, passage fait une seule fois')
            check(sorted(z['id'] for z in x1['plans']) == sorted(z['id'] for z in y1['plans']) and len(x1['plans']) == 2, 'un seul nouveau plan sur les deux appareils')
            check(autres(x1) == autres(dx), 'deux appareils : rien d’autre n’a changé')
            er = [z for z in e1 + e2 if 'Failed to load' not in z]; check(not er, 'aucune erreur JavaScript : ' + ' | '.join(er)); await b.close()
    finally:
        srv.terminate()

if __name__ == '__main__': asyncio.run(main())
