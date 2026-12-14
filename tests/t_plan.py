"""Plan de classe : formes (ajout, déplacement, rotation, taille, couleur), élèves glissés à la souris
et au doigt, élèves qui suivent leur table, répartition automatique, annulation, impression."""
import asyncio
from playwright.async_api import async_playwright
from common import *
from donnees import ELEVES, SEED_ELEVES

TOS = "([x,y])=>{const s=document.getElementById('pl-svg');const p=s.createSVGPoint();p.x=x;p.y=y;const q=p.matrixTransform(s.getScreenCTM());return [q.x,q.y]}"
PLANS = "new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>{const t=q.result.transaction('plans').objectStore('plans').getAll();t.onsuccess=()=>r(t.result)}})"

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p, 1440, 1000)
            async def drag(a, z, steps=8):
                await pg.mouse.move(*a); await pg.mouse.down(); await pg.mouse.move(*z, steps=steps); await pg.mouse.up(); await pg.wait_for_timeout(650)
            async def mid(sel):
                bb = await pg.locator(sel).first.bounding_box(); return (bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2)
            async def plan(): return (await pg.evaluate(PLANS))[0]
            await pg.goto(URL); await pg.wait_for_timeout(1200); await pg.evaluate(SEED_ELEVES, ELEVES)
            await pg.goto('about:blank'); await pg.goto(URL + '#plan'); await pg.wait_for_timeout(900)
            await pg.click('[data-act=pl-new]'); await pg.wait_for_timeout(600)
            for k, x, y in [('regroupement', 40, 40), ('table', 120, 380), ('table', 120, 540), ('table-hexa', 380, 420), ('table-ronde', 600, 300)]:
                await pg.click(f'[data-add="{k}"]'); await pg.wait_for_timeout(650)
                el = [e for e in (await plan())['elements'] if e['k'] == k][-1]
                await drag(await pg.evaluate(TOS, [el['x'] + el['w'] / 2, el['y'] + el['h'] / 2]), await pg.evaluate(TOS, [x + el['w'] / 2, y + el['h'] / 2]))
            pl = await plan(); check(len(pl['elements']) == 5, 'cinq formes posées')
            t1, t2 = [e for e in pl['elements'] if e['k'] == 'table']
            check((t1['x'], t1['y']) == (120, 380), 'forme déplacée et alignée sur 10 cm')
            await pg.click(f'[data-el="{t2["id"]}"]'); await pg.wait_for_timeout(200)
            await drag(await mid('[data-h=rt]'), await pg.evaluate(TOS, [t2['x'] + t2['w'] / 2 + 200, t2['y'] + t2['h'] / 2]))
            check([e['rot'] for e in (await plan())['elements'] if e['id'] == t2['id']] == [90], 'rotation à 90° par la poignée')
            await pg.click(f'[data-el="{t1["id"]}"]'); await pg.wait_for_timeout(200)
            await drag(await mid('[data-h=rs]'), await pg.evaluate(TOS, [t1['x'] + 180, t1['y'] + 70]))
            check([(e['w'], e['h']) for e in (await plan())['elements'] if e['id'] == t1['id']] == [(180, 70)], 'table redimensionnée à 180 × 70 cm')
            await pg.fill('[data-pf=label]', 'Table des fusées'); await pg.click('[data-act=pl-col][data-c="#BBCFF4"]'); await pg.wait_for_timeout(600)
            check([e['label'] for e in (await plan())['elements'] if e['id'] == t1['id']] == ['Table des fusées'], 'texte de la table')
            for kid, (x, y) in [('k0', (t1['x'] + 30, t1['y'] - 25)), ('k16', (t1['x'] + 120, t1['y'] - 25))]:
                await drag(await mid(f'[data-kid="{kid}"]'), await pg.evaluate(TOS, [x, y]), 12)
            pl = await plan(); check([s['parent'] == t1['id'] for s in pl['eleves']] == [True, True], 'deux élèves glissés à la souris, rattachés à la table')
            avant = {s['id']: (s['x'], s['y']) for s in pl['eleves']}
            await drag(await pg.evaluate(TOS, [t1['x'] + 60, t1['y'] + 40]), await pg.evaluate(TOS, [t1['x'] + 60, t1['y'] + 10]))
            pl = await plan(); tb = [e for e in pl['elements'] if e['id'] == t1['id']][0]; dy = tb['y'] - t1['y']
            check(dy == -30 and all((s['x'], s['y']) == (avant[s['id']][0], avant[s['id']][1] + dy) for s in pl['eleves']), f"les élèves suivent la table déplacée de {dy} cm")
            if await pg.locator('[data-act=pl-unsel]').count(): await pg.click('[data-act=pl-unsel]')
            await pg.click('[data-act=pl-auto]'); await pg.wait_for_timeout(700); pl = await plan()
            check(len(pl['eleves']) > 12 and all(s['parent'] for s in pl['eleves']), f"répartition automatique ({len(pl['eleves'])} élèves à une table)")
            await pg.keyboard.press('Control+z'); await pg.wait_for_timeout(700)
            check(len((await plan())['eleves']) == 2, 'Ctrl+Z annule la répartition')
            # au doigt (écran tactile simulé)
            if CHROMIUM:  # simulation du doigt disponible avec Chrome seulement
                cdp = await pg.context.new_cdp_session(pg); await cdp.send('Emulation.setTouchEmulationEnabled', {'enabled': True, 'maxTouchPoints': 5})
                async def doigt(a, z):
                    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': a[0], 'y': a[1]}]})
                    for i in range(1, 11):
                        await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': a[0] + (z[0] - a[0]) * i / 10, 'y': a[1] + (z[1] - a[1]) * i / 10}]}); await pg.wait_for_timeout(16)
                    await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(800)
                await doigt(await mid('[data-kid="k5"]'), await pg.evaluate(TOS, [450, 330]))
                check(any(s['id'] == 'k5' for s in (await plan())['eleves']), 'élève glissé au doigt sur le plan')
                await doigt(await mid('[data-st="k5"]'), (700, 3))
                check(not any(s['id'] == 'k5' for s in (await plan())['eleves']), 'élève retiré au doigt en le sortant de la pièce')
            await pg.click('[data-act=pl-pdf]'); await pg.wait_for_timeout(500)
            check('Table des fusées' in await pg.inner_html('#print-root'), 'impression du plan')
            if CHROMIUM: await pg.pdf(path=str(OUT / 'plan-de-classe.pdf'), prefer_css_page_size=True, print_background=True)
            check(not errs, 'aucune erreur JavaScript : ' + '; '.join(errs))
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
