"""Calendrier scolaire (jours fériés, vacances par zone, jours sans classe), vue période et mode journée.
L'horloge est fixée au mercredi 30 décembre 2026, pendant les vacances de Noël."""
import asyncio, datetime
from playwright.async_api import async_playwright
from common import *
from donnees import CLASSE, PLANIF

SETTINGS = "new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction('meta').objectStore('meta').get('settings');t.onsuccess=()=>r(t.result)}})"
JOURNAUX = "new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction('journaux').objectStore('journaux').getAll();t.onsuccess=()=>r(t.result)}})"
SEQUENCES = r"""async()=>{const db=await new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result)});
 const st=await new Promise(r=>{const q=db.transaction('meta').objectStore('meta').get('settings');q.onsuccess=()=>r(q.result)});
 const an=st.annees[0].id; const put=(v)=>new Promise(r=>{const t=db.transaction('sequences','readwrite');t.objectStore('sequences').put(v);t.oncomplete=r});
 await put({id:'sq1',titre:'La pâte à modeler',commentaire:'',domaine:'Activités artistiques',niveaux:['PS'],annees:[an],periodes:['P2'],seances:[{id:'s1',titre:'Séance 1',commentaire:'',ateliers:[{atelierId:'a1',niveau:'PS'}]},{id:'s2',titre:'Séance 2',commentaire:'',ateliers:[{atelierId:'a4',niveau:'PS'}]}],createdAt:1,updatedAt:1});
 await put({id:'sq2',titre:'Les galettes du monde',commentaire:'',domaine:'Langage oral et écrit',niveaux:['GS'],annees:[an],periodes:['P2'],seances:[{id:'s3',titre:'Séance 1',commentaire:'',ateliers:[]}],createdAt:1,updatedAt:1});}"""

# Calcul indépendant des jours de classe 2026-2027, zone B, classe les lundis, mardis, jeudis et vendredis
def jours_attendus(debut, fin):
    d0 = datetime.date.fromisoformat
    vac = [('2026-10-17', '2026-11-01'), ('2026-12-19', '2027-01-03'), ('2027-02-20', '2027-03-07'), ('2027-04-17', '2027-05-02'), ('2027-05-06', '2027-05-09'), ('2027-07-03', '2027-08-31')]
    feries = {'2026-11-11', '2026-11-01', '2026-12-25', '2027-01-01', '2027-03-29', '2027-05-01', '2027-05-06', '2027-05-08', '2027-05-17', '2027-07-14'}
    n, d = 0, d0(debut)
    while d <= d0(fin):
        iso = d.isoformat()
        if d.weekday() in (0, 1, 3, 4) and iso not in feries and not any(a <= iso <= b for a, b in vac): n += 1
        d += datetime.timedelta(days=1)
    return n

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p)
            await pg.clock.set_fixed_time(datetime.datetime(2026, 12, 30, 10, 0))
            await pg.goto(URL); await pg.wait_for_timeout(1200)
            await pg.evaluate(CLASSE); await pg.evaluate(PLANIF); await pg.evaluate(SEQUENCES)
            await pg.goto('about:blank'); await pg.goto(URL + '#accueil'); await pg.wait_for_timeout(1200)
            head = await pg.inner_text('.home-head')
            check('Pas de classe aujourd’hui : Vacances de Noël' in head, f'accueil : vacances de Noël indiquées ({head.strip()[:80]})')
            check('Prochaine journée de classe : Lundi 4 janvier' in await pg.inner_text('.dash'), 'accueil : prochaine journée de classe au retour des vacances')

            # Réglages : calendrier de l'année
            await pg.goto(URL + '#reglages'); await pg.wait_for_timeout(1000)
            st = await pg.evaluate(SETTINGS); an = st['annees'][0]
            await pg.click('.cal-det > summary'); await pg.wait_for_timeout(300)
            summ = await pg.inner_text('.cal-det > summary')
            n = jours_attendus(an['debut'], an['fin'])
            check('zone B' in summ and f'{n} jours de classe' in summ, f'zone B par défaut, {n} jours de classe comptés ({summ})')
            fer = await pg.eval_on_selector_all('.cy-d.ferie', 'els=>els.map(e=>e.title)')
            check(any('Lundi de Pentecôte' in t and '17 mai' in t for t in fer) and any('Lundi de Pâques' in t and '29 mars' in t for t in fer), 'jours fériés calculés : lundi de Pâques et de Pentecôte 2027')
            check(any('Pont de l’Ascension' in t and '7 mai' in t for t in await pg.eval_on_selector_all('.cy-d.vacances', 'els=>els.map(e=>e.title)')), 'pont de l’Ascension (vendredi 7 mai)')
            check(await pg.input_value('input[data-anp=P4]') == '2027-03-08', 'période 4 au retour des vacances d’hiver de la zone B')
            await pg.screenshot(path=str(OUT / 'calendrier-reglages.png'), full_page=True)
            # zone A : vacances d'hiver du 13 au 28 février, période 4 le 1er mars
            await pg.select_option('select[data-cal=zone]', 'A'); await pg.wait_for_timeout(800)
            st = await pg.evaluate(SETTINGS)
            check(st['annees'][0].get('zone') == 'A', 'zone A enregistrée')
            check(await pg.input_value('input[data-anp=P4]') == '2027-03-01', 'zone A : période 4 le 1er mars')
            vac = await pg.eval_on_selector_all('.cy-d.vacances', 'els=>els.map(e=>e.title)')
            check(any('15 févr' in t and 'hiver' in t for t in vac), 'zone A : vacances d’hiver mi-février')
            await pg.select_option('select[data-cal=zone]', 'B'); await pg.wait_for_timeout(800)
            # jour sans classe ajouté : journée pédagogique le vendredi 8 janvier
            await pg.click('[data-act=cal-off-add]'); await pg.wait_for_timeout(600)
            await pg.fill('input[data-cal=odate]', '2027-01-08'); await pg.dispatch_event('input[data-cal=odate]', 'change'); await pg.wait_for_timeout(600)
            await pg.fill('input[data-cal=onom]', 'Journée pédagogique'); await pg.dispatch_event('input[data-cal=onom]', 'change'); await pg.wait_for_timeout(600)
            st = await pg.evaluate(SETTINGS)
            check(st['annees'][0]['joursOff'] == [{'date': '2027-01-08', 'fin': '', 'nom': 'Journée pédagogique'}], 'jour sans classe enregistré')
            check(f'{n - 1} jours de classe' in await pg.inner_text('.cal-det > summary'), 'un jour de classe de moins')
            # saisie à la main puis retour au calendrier officiel
            await pg.fill('tr[data-vi="0"] input[data-cal=vfin]', '2026-11-03'); await pg.dispatch_event('tr[data-vi="0"] input[data-cal=vfin]', 'change'); await pg.wait_for_timeout(600)
            st = await pg.evaluate(SETTINGS)
            check(st['annees'][0]['vacances'][0]['fin'] == '2026-11-03', 'vacances modifiées à la main')
            await pg.click('[data-act=cal-officiel]'); await pg.wait_for_timeout(600)
            check('vacances' not in (await pg.evaluate(SETTINGS))['annees'][0], 'retour au calendrier officiel')
            await pg.click('input[data-s=alsaceMoselle]'); await pg.wait_for_timeout(600)
            fer = await pg.eval_on_selector_all('.cy-d.ferie', 'els=>els.map(e=>e.title)')
            check(any('Vendredi saint' in t for t in fer) and (await pg.evaluate(SETTINGS))['alsaceMoselle'] is True, 'Alsace-Moselle : Vendredi saint férié')
            await pg.click('input[data-s=alsaceMoselle]'); await pg.wait_for_timeout(600)

            # Vue période : période 3 par défaut (retour des vacances)
            await pg.goto(URL + '#periode'); await pg.wait_for_timeout(1000)
            check(await pg.inner_text('.pv-pers [aria-pressed=true]') == 'P3', 'vue période : P3 affichée pendant les vacances de Noël')
            check(await pg.locator('.pv-vac:has-text("Vacances d’hiver")').count() == 1, 'vacances d’hiver en fin de période')
            hd = await pg.inner_text('#pv-table thead')
            check('Journée pédagogique' in hd, 'jour sans classe signalé dans la semaine')
            gaps = await pg.inner_text('.pv-gaps')
            check('7 semaines sans planification' in gaps, f'trous : semaines sans planification ({gaps})')
            await pg.screenshot(path=str(OUT / 'periode-p3.png'), full_page=True)
            await pg.click('.pv-pers a:has-text("P2")'); await pg.wait_for_timeout(900)
            wk = pg.locator('#pv-table thead th.pv-wk').filter(has_text='7 déc')
            check(await wk.count() == 1, 'P2 : semaine du 7 décembre')
            check('ateliers' in await pg.inner_text('.pv-plan'), 'semaine planifiée : nombre d’ateliers')
            check(await pg.locator('.pv-day.on[data-d="2026-12-08"]').count() == 1, 'cahier du 8 décembre prêt')
            row = pg.locator('tr.pv-seq').filter(has_text='La pâte à modeler')
            check('S. 1' in await row.inner_text(), 'séquence en cours la semaine où son atelier est planifié')
            check('jamais planifiée' in await pg.locator('tr.pv-seq').filter(has_text='Les galettes du monde').inner_text(), 'séquence de la période jamais planifiée signalée')
            check(await pg.locator('.pv-vac:has-text("Vacances de Noël")').count() == 1, 'vacances de Noël en fin de P2')
            await pg.screenshot(path=str(OUT / 'periode-p2.png'), full_page=True)
            # trou de planification : ouvre la création de la semaine
            await pg.click('[data-act=pv-plan][data-l="2026-11-16"]'); await pg.wait_for_timeout(500)
            check(await pg.input_value('#np-date') == '2026-11-16', 'trou : création de la semaine du 16 novembre proposée')
            await pg.click('[data-act=np-go]'); await pg.wait_for_timeout(800)
            check(pg.url.split('#')[1].startswith('planification/'), 'semaine créée et ouverte')
            # cahier manquant : créé depuis la vue période
            await pg.goto(URL + '#periode'); await pg.wait_for_timeout(600)
            await pg.click('.pv-pers a:has-text("P2")'); await pg.wait_for_timeout(600)
            await pg.click('.pv-day[data-d="2026-12-10"]'); await pg.wait_for_timeout(1200)
            check(any(j.get('date') == '2026-12-10' for j in await pg.evaluate(JOURNAUX)) and '#journaux/' in pg.url, 'cahier du 10 décembre créé depuis la vue période')
            # planification : jours sans classe hachurés (lundi de Pâques)
            await pg.goto(URL + '#planification'); await pg.wait_for_timeout(600)
            await pg.click('[data-act=pl-new]'); await pg.fill('#np-date', '2027-03-29'); await pg.click('[data-act=np-go]'); await pg.wait_for_timeout(900)
            check('Lundi de Pâques' in await pg.inner_text('th.th-off'), 'planification : lundi de Pâques signalé')
            check(not errs, 'aucune erreur JavaScript : ' + ' | '.join(errs))
            await b.close()

            # Mode journée : mardi 8 décembre, 9 h 30
            b, pg, errs = await newpage(p, 1180, 820)
            await pg.clock.install(time=datetime.datetime(2026, 12, 8, 9, 30))
            await pg.goto(URL); await pg.wait_for_timeout(1200)
            await pg.evaluate(CLASSE); await pg.evaluate(PLANIF)
            await pg.goto('about:blank'); await pg.goto(URL + '#accueil'); await pg.wait_for_timeout(1200)
            await pg.click('a:has-text("Mode journée")'); await pg.wait_for_timeout(900)
            check(pg.url.endswith('#journee/2026-12-08'), 'accueil : bouton Mode journée')
            check(not await pg.is_visible('.rail'), 'plein écran : le menu est masqué')
            now = pg.locator('.jn-c.now')
            check(await now.count() == 1 and 'Ateliers' in await now.inner_text(), 'créneau en cours : Ateliers (9 h 20 – 10 h 05)')
            check('encore 35 min' in await now.inner_text(), 'temps restant affiché')
            check('Pâte à modeler' in await now.inner_text() and 'ATSEM' in await now.inner_text(), 'ateliers et encadrement du créneau')
            check(await pg.locator('.jn-c.past').count() == 2, 'créneaux passés atténués')
            await pg.screenshot(path=str(OUT / 'mode-journee.png'))
            await pg.clock.run_for(61 * 60 * 1000); await pg.wait_for_timeout(300)
            check('Récréation' in await pg.inner_text('.jn-c.now'), '1 h plus tard : récréation en cours')
            await pg.clock.run_for(10 * 60 * 1000); await pg.wait_for_timeout(300)
            check('Motricité' in await pg.inner_text('.jn-c.now'), 'puis motricité')
            await pg.click('[data-act=jn-go][aria-label="Jour de classe suivant"]'); await pg.wait_for_timeout(700)
            check(pg.url.endswith('#journee/2026-12-10'), 'jour suivant : jeudi (pas de classe le mercredi)')
            check(await pg.locator('[data-act=jn-create]').count() == 1, 'jour sans cahier : préparation proposée')
            await pg.goto(URL + '#journee/2027-01-04'); await pg.wait_for_timeout(600)
            await pg.click('[data-act=jn-go][aria-label="Jour de classe précédent"]'); await pg.wait_for_timeout(700)
            check(pg.url.endswith('#journee/2026-12-18'), 'jour précédent : vendredi 18 décembre, avant les vacances')
            await pg.goto(URL + '#journee/2026-12-25'); await pg.wait_for_timeout(600)
            check('Vacances de Noël' in await pg.inner_text('.jn-off'), 'jour de vacances signalé')
            await pg.goto(URL + '#journaux/jx1'); await pg.wait_for_timeout(800)
            await pg.click('a:has-text("Mode journée")'); await pg.wait_for_timeout(600)
            await pg.click('[data-act=jn-quit]'); await pg.wait_for_timeout(700)
            check(pg.url.endswith('#journaux/jx1') and await pg.is_visible('.rail'), 'Quitter : retour au cahier journal, menu visible')
            check(not errs, 'aucune erreur JavaScript : ' + ' | '.join(errs))
            await b.close()
    finally:
        srv.terminate()

asyncio.run(main())
