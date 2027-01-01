"""Planification : glisser un atelier vers une autre case, le copier ou le déplacer par la fenêtre, et cahiers déjà créés
mis à jour tout seuls, sans toucher aux jours passés ni à ce qui est fait à la main."""
import asyncio, datetime, json
from playwright.async_api import async_playwright
from common import *
from donnees import CLASSE, PLANIF

LIRE = "s=>new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction(s).objectStore(s).getAll();t.onsuccess=()=>{q.result.close();r(t.result)}}})"

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p, 1366, 1700)
            await pg.clock.set_fixed_time(datetime.datetime(2026, 12, 8, 7, 30))
            await pg.goto(URL); await pg.wait_for_timeout(1000); await pg.evaluate(CLASSE); await pg.evaluate(PLANIF)
            async def va(h): await pg.goto('about:blank'); await pg.goto(URL + h); await pg.wait_for_timeout(900)
            async def plan(): return next(x for x in await pg.evaluate(LIRE, 'plannings') if x['id'] == 'plx')
            async def cahiers(): return {x['date']: x for x in await pg.evaluate(LIRE, 'journaux') if x.get('date')}
            def ats(j, debut, k): return next((c for c in j['creneaux'] if c['debut'] == debut), {}).get('cells', {}).get(k, {}).get('ateliers', [])
            case = lambda p_, t, d: sorted((e['atelierId'], e['niveau'], e.get('encadrement', '')) for e in p_['cells'].get(f'{t}|{d}', []))
            td = lambda t, d: pg.locator(f'#pl-editor tr[data-tid={t}] td.pc[data-d="{d}"]')
            chip = lambda t, d, txt: td(t, d).locator('.pchip').filter(has_text=txt).first
            plein = lambda q: {k: v for k, v in q['cells'].items() if v}
            info = lambda: pg.inner_text('#plan-info')
            async def glisser(src, dst, lacher=True):
                await src.scroll_into_view_if_needed(); a = await src.locator('.pchip-drag').bounding_box(); z = await dst.bounding_box()
                await pg.mouse.move(a['x'] + a['width'] / 2, a['y'] + a['height'] / 2); await pg.mouse.down(); await pg.mouse.move(a['x'] + 30, a['y'] + 20, steps=3)
                await pg.mouse.move(z['x'] + z['width'] / 2, z['y'] + min(60, z['height'] / 2), steps=8); await pg.wait_for_timeout(60)
                if lacher: await pg.mouse.up(); await pg.wait_for_timeout(900)
            # cahiers de lundi (passé), mardi (aujourd'hui) et jeudi ; pas de cahier le vendredi
            await va('#journaux')
            for d in ['2026-12-07', '2026-12-10']:
                await pg.click('[data-act=j-new]'); await pg.fill('#nj-date', d); await pg.click('[data-act=nj-create]'); await pg.wait_for_timeout(800)
            await va('#planification/plx'); await pg.click('[data-act=pl-journaux]'); await pg.wait_for_timeout(1500)
            ven = next(x for d, x in (await cahiers()).items() if d == '2026-12-11')
            await pg.evaluate("id=>new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction('journaux','readwrite');t.objectStore('journaux').delete(id);t.oncomplete=()=>{q.result.close();r()}}})", ven['id'])
            await va('#planification/plx'); p0, c0 = await plan(), await cahiers()
            check('a6' in ats(c0['2026-12-10'], '09:20', 'MS') and '2026-12-11' not in c0, 'départ : jeudi rempli par la planification, pas de cahier vendredi')
            fiches0 = await pg.evaluate(LIRE, 'ateliers')

            # ---- glisser : jeudi 9 h 20 (a6, MS, autonomie) vers mardi 13 h 30 ----
            nom6 = next(a['titre'] for a in fiches0 if a['id'] == 'a6')
            await glisser(chip('t1', 4, nom6), td('t2', 2), lacher=False)
            check(await pg.locator('.pc-cible').count() == 1 and await pg.locator('.pchip-ombre').count() == 1, 'pendant le geste : la case visée est entourée'); await pg.screenshot(path=str(OUT / 'planif-glisser.png'))
            await pg.mouse.up(); await pg.wait_for_timeout(900); p1, c1 = await plan(), await cahiers()
            check(('a6', 'MS', 'autonomie') in case(p1, 't2', 2) and not any(x[0] == 'a6' for x in case(p1, 't1', 4)), 'déplacé, avec son niveau et son encadrement')
            reste = lambda q: {k: sorted(json.dumps(e, sort_keys=True) for e in v) for k, v in q['cells'].items() if k not in ('t1|4', 't2|2') and v}
            check(reste(p1) == reste(p0) and p1['tranches'] == p0['tranches'], 'toutes les autres cases sont identiques')
            check('a6' in ats(c1['2026-12-08'], '13:30', 'MS') and 'a6' not in ats(c1['2026-12-10'], '09:20', 'MS'), 'cahiers de mardi et jeudi mis à jour tout seuls')
            check('mardi et jeudi mis à jour' in await info(), f'annoncé ({(await info())[:90]})')
            check(c1['2026-12-07'] == c0['2026-12-07'] and '2026-12-11' not in c1, 'lundi intact, aucun cahier créé')
            await pg.click('#plan-info [data-pi=undo]'); await pg.wait_for_timeout(700); p2, c2 = await plan(), await cahiers()
            check(plein(p2) == plein(p0) and all(c2[d]['creneaux'] == c0[d]['creneaux'] for d in c0), 'Annuler : planification et cahiers comme avant')
            # lâché hors de la grille, ou Échap : rien
            await glisser(chip('t1', 4, nom6), pg.locator('h1').first); await glisser(chip('t1', 4, nom6), td('t2', 2), lacher=False); await pg.keyboard.press('Escape'); await pg.mouse.up(); await pg.wait_for_timeout(300)
            check(plein(await plan()) == plein(p0) and await pg.locator('.pchip-ombre').count() == 0 and await pg.locator('#dlg[open]').count() == 0, 'lâché ailleurs ou Échap : rien ne change')

            # ---- copier par la fenêtre ----
            await chip('t1', 4, nom6).locator('[data-act=pl-copier]').click(); await pg.wait_for_timeout(300)
            check(await pg.locator('#dlg [data-cible="t1|4"]').is_disabled(), 'la case d’origine n’est pas proposée')
            for k in ['t1|2', 't2|4', 't3|5']: await pg.click(f'#dlg [data-cible="{k}"]')
            await pg.screenshot(path=str(OUT / 'planif-copier.png')); await pg.click('[data-act=pc-ok]'); await pg.wait_for_timeout(900); p3, c3 = await plan(), await cahiers()
            check(all(('a6', 'MS', 'autonomie') in case(p3, t, d) for t, d in [('t1', 4), ('t1', 2), ('t2', 4), ('t3', 5)]), 'copié dans trois cases, l’original reste')
            ids = [e['id'] for v in p3['cells'].values() for e in v]; check(len(ids) == len(set(ids)), 'chaque copie est indépendante')
            check('a6' in ats(c3['2026-12-08'], '09:20', 'MS') and '2026-12-11' not in c3, 'cahier de mardi complété, toujours pas de cahier vendredi')
            # doublon refusé
            n = len(ids); await glisser(chip('t1', 4, nom6), td('t1', 2)); check(len([e for v in (await plan())['cells'].values() for e in v]) == n and 'déjà prévu' in await pg.inner_text('#toast'), 'déjà prévu à cet endroit : refusé, rien de perdu')
            # simple appui sur la poignée : la fenêtre, en mode déplacer
            await chip('t3', 5, nom6).locator('.pchip-drag').click(); await pg.wait_for_timeout(300); await pg.check('#dlg input[value=deplacer]')
            await pg.click('#dlg [data-cible="t2|5"]'); await pg.click('#dlg [data-cible="t2|1"]'); check(await pg.locator('#dlg [data-cible][aria-pressed=true]').count() == 1, 'déplacer : une seule case à la fois')
            await pg.click('[data-act=pc-ok]'); await pg.wait_for_timeout(900); p4, c4 = await plan(), await cahiers()
            check(any(x[0] == 'a6' for x in case(p4, 't2', 1)) and not any(x[0] == 'a6' for x in case(p4, 't3', 5)), 'déplacé par la fenêtre')
            check(c4['2026-12-07'] == c0['2026-12-07'] and 'jour passé, non modifié' in await info(), 'lundi est passé : son cahier ne bouge pas, et c’est dit')

            # ---- ce qui est fait à la main est respecté ----
            jeu = c4['2026-12-10']['id']; await va('#journaux/' + jeu)
            await pg.locator('[data-act=chip-del][data-aid=a6][data-k=MS]').first.click(); await pg.wait_for_timeout(700)       # retiré à la main (9 h 20)
            await pg.locator('.chip-enc[data-aid=a2][data-k=PS]').first.click(); await pg.wait_for_timeout(700)                 # encadrement réglé à la main
            await pg.locator('tr[data-cid]').filter(has=pg.locator('.chip-enc[data-aid=a2][data-k=PS]')).first.locator('[data-act=link-atelier][data-k=GS]').click(); await pg.wait_for_timeout(300)
            await pg.locator('#dlg2 .pk-item').filter(has_text=next(a['titre'] for a in fiches0 if a['id'] == 'a3')).first.click(); await pg.wait_for_timeout(800)   # ajouté à la main
            m = next(x for x in await pg.evaluate(LIRE, 'journaux') if x['id'] == jeu); enc = next(c for c in m['creneaux'] if c['debut'] == '09:20')['cells']['PS']['enc'].get('a2')
            await va('#planification/plx')
            await chip('t1', 4, nom6).locator('[data-act=pl-enc]').click(); await pg.wait_for_timeout(700)
            await chip('t1', 4, next(a['titre'] for a in fiches0 if a['id'] == 'a2')).locator('[data-act=pl-enc]').click(); await pg.wait_for_timeout(700)
            m = next(x for x in await pg.evaluate(LIRE, 'journaux') if x['id'] == jeu); cel = next(c for c in m['creneaux'] if c['debut'] == '09:20')['cells']
            check('a6' not in cel['MS']['ateliers'], 'retiré à la main du cahier : il n’y revient pas')
            check(cel['PS']['enc'].get('a2') == enc and 'a3' in cel['GS']['ateliers'], 'encadrement et atelier choisis à la main : gardés')
            # encadrement : suit la planification quand il n'a pas été réglé à la main, tour complet compris
            nom1 = next(a['titre'] for a in fiches0 if a['id'] == 'a1'); lu = []
            for _ in range(4):
                await chip('t1', 4, nom1).locator('[data-act=pl-enc]').click(); await pg.wait_for_timeout(600)
                m = next(x for x in await pg.evaluate(LIRE, 'journaux') if x['id'] == jeu); e1 = next(c for c in m['creneaux'] if c['debut'] == '09:20')['cells']['GS'].get('enc', {}).get('a1', ''); lu.append(e1 == dict((x[0], x[2]) for x in case(await plan(), 't1', 4))['a1'])
            check(lu == [True] * 4, 'encadrement changé dans la planification : suivi dans le cahier')
            # remis exprès dans la planification : il revient
            await chip('t1', 4, nom6).locator('[data-act=pl-rm]').click(); await pg.wait_for_timeout(600); await glisser(chip('t2', 4, nom6), td('t1', 4))
            m = next(x for x in await pg.evaluate(LIRE, 'journaux') if x['id'] == jeu); check('a6' in ats(m, '09:20', 'MS') and 'a3' in ats(m, '09:20', 'GS'), 'replacé exprès à cet endroit : il revient dans le cahier')
            # annuler après une modification du cahier : le cahier est laissé
            await chip('t1', 4, nom6).locator('[data-act=pl-rm]').click(); await pg.wait_for_timeout(600); check('a6' not in ats(next(x for x in await pg.evaluate(LIRE, 'journaux') if x['id'] == jeu), '09:20', 'MS'), 'retiré de la planification : retiré du cahier')

            # ---- à la main, comme avant : + atelier, et automatique coupé ----
            await pg.uncheck('[data-pl-auto]'); await pg.wait_for_timeout(600); av = await cahiers()
            await td('t3', 2).locator('[data-act=pl-add]').click(); await pg.wait_for_timeout(300); await pg.locator('dialog[open] .pk-item').first.click(); await pg.wait_for_timeout(800)
            check(len(case(await plan(), 't3', 2)) == 1 and await cahiers() == av, '« + atelier » fonctionne comme avant ; automatique coupé : aucun cahier ne change')
            await va('#journaux/' + av['2026-12-08']['id']); check('1 atelier à ajouter' in await pg.inner_text('div.jr-plan'), 'le bandeau « Mettre à jour ce cahier » est toujours là')
            await va('#planification/plx'); check(not await pg.is_checked('[data-pl-auto]'), 'le choix est retenu'); await pg.click('[data-act=pl-journaux]'); await pg.wait_for_timeout(1500)
            check(len(await cahiers()) == len(av) + 1, 'le bouton crée toujours les cahiers manquants')
            check(await pg.evaluate(LIRE, 'ateliers') == fiches0, 'les fiches d’ateliers n’ont jamais changé')
            check(await pg.evaluate("[...document.querySelectorAll('.pchip')].every(e=>e.scrollWidth<=e.clientWidth+2)"), 'étiquettes : rien ne dépasse')
            check(not errs, 'aucune erreur JavaScript : ' + ' | '.join(errs)); await b.close()

            # ---- au doigt (tactile simulé) : la poignée déplace, le reste fait défiler ----
            b = await lancer(p); ctx = await b.new_context(viewport={'width': 820, 'height': 1180}, has_touch=True, locale='fr-FR'); await ctx.add_init_script(INIT); pg = await ctx.new_page()
            await pg.goto(URL); await pg.wait_for_timeout(900); await pg.evaluate(CLASSE); await pg.evaluate(PLANIF); await pg.goto('about:blank'); await pg.goto(URL + '#planification/plx'); await pg.wait_for_timeout(900)
            td = lambda t, d: pg.locator(f'#pl-editor tr[data-tid={t}] td.pc[data-d="{d}"]')
            check(await pg.locator('.pchip-drag').first.evaluate("e=>getComputedStyle(e).touchAction") == 'none' and await pg.locator('.pchip').first.evaluate("e=>getComputedStyle(e).touchAction") != 'none', 'seule la poignée retient le doigt')
            await td('t1', 2).scroll_into_view_if_needed()
            await pg.evaluate("""()=>{const q=(t,d)=>document.querySelector(`#pl-editor tr[data-tid=${t}] td.pc[data-d="${d}"]`);const h=q('t1',1).querySelector('.pchip-drag'),a=h.getBoundingClientRect(),z=q('t1',2).getBoundingClientRect();
              const ev=(n,x,y,el)=>el.dispatchEvent(new PointerEvent(n,{bubbles:true,cancelable:true,pointerId:7,pointerType:'touch',isPrimary:true,button:0,clientX:x,clientY:y}));
              const X=z.left+z.width/2,Y=Math.max(90,z.top+20);ev('pointerdown',a.left+9,a.top+9,h);ev('pointermove',a.left+40,a.top+9,h);ev('pointermove',X,Y,h);ev('pointerup',X,Y,h)}""")
            await pg.wait_for_timeout(900); q = next(x for x in await pg.evaluate(LIRE, 'plannings') if x['id'] == 'plx')
            check(len(q['cells']['t1|1']) == 2 and len(q['cells']['t1|2']) == 4, 'au doigt : déplacé de lundi à mardi'); await b.close()
    finally:
        srv.terminate()

asyncio.run(main())
