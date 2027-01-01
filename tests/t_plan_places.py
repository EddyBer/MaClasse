"""Plan de classe : un élève peut avoir plusieurs places (coin regroupement, table…), indépendantes les unes des autres."""
import asyncio
from playwright.async_api import async_playwright
from common import *
from donnees import ELEVES, SEED_ELEVES

TOS = "([x,y])=>{const s=document.getElementById('pl-svg');const p=s.createSVGPoint();p.x=x;p.y=y;const q=p.matrixTransform(s.getScreenCTM());return [q.x,q.y]}"
PLANS = "new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction('plans').objectStore('plans').getAll();t.onsuccess=()=>{q.result.close();r(t.result)}}})"
# plan fait avec l'ancienne version : une place par élève, sans identifiant de place ; k1 est posé dans le coin, sans rattachement
ANCIEN = """async()=>{const db=await new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result)});const el=(id,k,x,y,w,h,label='')=>({id,k,x,y,w,h,rot:0,c:'#F1DFC4',label});
 const t=db.transaction('plans','readwrite');t.objectStore('plans').put({id:'p1',nom:'Ma classe',anneeId:'',w:900,h:700,grille:true,aimant:true,taille:18,elements:[el('coin','regroupement',30,30,420,330,'Coin regroupement'),el('t1','table',560,120,200,70,'Table des bleus'),el('t2','table',560,420,200,70),el('t3','table',120,500,200,70)],
  eleves:[{id:'k0',x:600,y:100,parent:'t1'},{id:'k1',x:100,y:120,parent:null}],createdAt:1,updatedAt:1});await new Promise(r=>t.oncomplete=r);db.close()}"""

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p, 1440, 1100)
            async def drag(a, z):
                await pg.mouse.move(*a); await pg.mouse.down(); await pg.mouse.move(*z, steps=10); await pg.mouse.up(); await pg.wait_for_timeout(650)
            async def mid(sel):
                await pg.locator(sel).first.scroll_into_view_if_needed(); bb = await pg.locator(sel).first.bounding_box(); return (bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2)
            pos = lambda x, y: pg.evaluate(TOS, [x, y])
            async def plan(): return next(x for x in await pg.evaluate(PLANS) if x['id'] == 'p1')
            async def places(k): return [s for s in (await plan())['eleves'] if s['id'] == k]
            await pg.goto(URL); await pg.wait_for_timeout(900); await pg.evaluate(SEED_ELEVES, ELEVES); await pg.evaluate(ANCIEN)
            await pg.goto('about:blank'); await pg.goto(URL + '#plan/p1'); await pg.wait_for_timeout(900)
            check(await pg.locator('#pl-svg [data-st]').count() == 2, 'plan existant : ses deux élèves à leur place')

            # deuxième place : Léa (k0), déjà à la table des bleus, aussi au regroupement
            await drag(await mid('[data-kid=k0]'), await pos(250, 200)); l = await places('k0')
            check(len(l) == 2 and l[0] == {'id': 'k0', 'x': 600, 'y': 100, 'parent': 't1'} and l[1]['parent'] == 'coin', 'deuxième place ajoutée, la première n’a pas bougé')
            check('×2' in await pg.inner_text('[data-kid=k0]'), 'liste : Léa ×2')
            t = await pg.inner_text('#pl-props'); check('2 places sur ce plan' in t and 'Table des bleus' in t and 'Coin regroupement' in t, 'panneau : ses deux places')
            await drag(await mid('[data-kid=k0]'), await pos(660, 395)); check(len(await places('k0')) == 3, 'troisième place, à une autre table')
            await drag(await mid('[data-kid=k0]'), await pos(330, 260)); l = await places('k0'); check(len(l) == 3 and abs(l[1]['x'] - 330) < 4, 'redéposée dans le même coin : elle y change de place, sans doublon')
            # déplacer une place ne touche pas les autres ; un coin emporte ses élèves
            s = l[1]; await drag(await mid(f'[data-sk="{s["k"]}"]'), await pos(330, 150)); l2 = await places('k0')
            check(abs(l2[1]['y'] - 150) < 6 and l2[0] == l[0] and l2[2] == l[2], 'une place déplacée, les deux autres intactes')
            await drag(await pos(60, 330), await pos(80, 340)); l3 = await places('k0'); e = next(x for x in (await plan())['elements'] if x['id'] == 'coin')
            check(e['x'] == 50 and l3[1]['x'] == l2[1]['x'] + 20 and l3[0] == l2[0], 'le coin déplacé emporte ses élèves, pas ceux des tables')
            await pg.keyboard.press('Control+z'); await pg.wait_for_timeout(600); check(await places('k0') == l2, 'Ctrl+Z')
            # clic sur le prénom : passe d'une place à l'autre
            await pg.click('#pl-props [data-act=pl-unsel]') if await pg.locator('#pl-props [data-act=pl-unsel]').count() else None
            vus = []
            for _ in range(3): await pg.click('[data-kid=k0]'); await pg.wait_for_timeout(150); vus.append(await pg.get_attribute('#pl-svg .pl-st.sel', 'data-sk'))
            check(len(set(vus)) == 3, 'cliquer sur le prénom montre chaque place tour à tour')
            # retirer une place, garder les autres
            await pg.click('[data-act=pl-unplace]'); await pg.wait_for_timeout(600); check(len(await places('k0')) == 2, 'Retirer cette place : il en reste deux')

            # toute la classe au coin, puis autour des tables
            await pg.mouse.click(*(await pos(45, 345))); await pg.wait_for_timeout(200); await pg.click('[data-act=pl-coin]'); await pg.wait_for_timeout(700); q = await plan()
            coin = [x for x in q['eleves'] if 30 <= x['x'] <= 450 and 30 <= x['y'] <= 360]; check(len(coin) == 24 and len({x['id'] for x in coin}) == 24, f'toute la classe au regroupement, une fois chacun ({len(coin)})')
            await pg.screenshot(path=str(OUT / 'plan-places.png'))
            await pg.click('[data-act=pl-unsel]'); await pg.click('[data-act=pl-auto]'); await pg.wait_for_timeout(700); q2 = await plan()
            tables = [x for x in q2['eleves'] if x.get('parent') in ('t1', 't2', 't3')]; ids = [x['id'] for x in tables]
            check(len(ids) > 10 and len(ids) == len(set(ids)) and len([x for x in q2['eleves'] if 30 <= x['x'] <= 450 and 30 <= x['y'] <= 360]) == 24, f'puis autour des tables ({len(ids)}), sans quitter le coin')
            cles = [x.get('k') or x['id'] for x in q2['eleves']]; check(len(cles) == len(set(cles)), 'chaque place a son identifiant')
            await pg.screenshot(path=str(OUT / 'plan-places.png'))
            await pg.goto('about:blank'); await pg.goto(URL + '#plan/p1'); await pg.wait_for_timeout(900); check(await pg.locator('#pl-svg [data-st]').count() == len(q2['eleves']), 'tout est enregistré')
            await pg.evaluate("window.print=()=>{}"); await pg.click('[data-act=pl-pdf]'); await pg.wait_for_timeout(400); check(await pg.locator('#print-root [data-st=k0]').count() == len([x for x in q2['eleves'] if x['id'] == 'k0']), 'impression : toutes les places')
            await pg.evaluate("document.querySelector('#print-root').innerHTML=''"); await pg.click('[data-act=pl-dup]'); await pg.wait_for_timeout(700); n = next(x for x in await pg.evaluate(PLANS) if x['id'] != 'p1'); check(len(n['eleves']) == len(q2['eleves']), 'plan dupliqué avec toutes les places')
            check(not errs, 'aucune erreur JavaScript : ' + ' | '.join(errs)); await b.close()
    finally:
        srv.terminate()

asyncio.run(main())
