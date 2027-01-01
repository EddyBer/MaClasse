"""Fenêtres de choix d'atelier (« + atelier ») : taille correcte partout, y compris sur iPad (moteur de Safari)."""
import asyncio, datetime
from playwright.async_api import async_playwright
from common import *
from donnees import CLASSE, PLANIF, PROGRESSION

SEQ = r"""async()=>{const db=await new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result)});await new Promise(r=>{const t=db.transaction('sequences','readwrite');t.objectStore('sequences').put({id:'sq1',titre:'Séquence test',commentaire:'',domaine:'',niveaux:['PS'],annees:[],periodes:[],seances:[{id:'s1',titre:'Séance 1',commentaire:'',ateliers:[]}],createdAt:1,updatedAt:1});t.oncomplete=r})}"""
MESURE = """()=>{const d=document.querySelector('dialog[open]'); if(!d) return null; const b=d.getBoundingClientRect(); const l=d.querySelector('.pk-list'); const lb=l?l.getBoundingClientRect():{height:0}; return {w:Math.round(b.width),h:Math.round(b.height),l:Math.round(lb.height),items:d.querySelectorAll('.pk-item').length}}"""

async def mesurer(pg, nom, vw):
    await pg.wait_for_timeout(600)
    m = await pg.evaluate(MESURE)
    print('   ', nom, m, flush=True)
    ok = m and m['w'] >= min(560, vw - 40) and m['h'] >= 380 and m['l'] >= 200 and m['items'] >= 2
    check(bool(ok), f'{nom} : fenêtre de bonne taille ({m})')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            for vw, vh, nom in [(1180, 820, 'iPad paysage'), (820, 1180, 'iPad portrait')]:
                b, pg, errs = await newpage(p, vw, vh)
                await pg.clock.set_fixed_time(datetime.datetime(2026, 12, 8, 9, 0))
                await pg.goto(URL); await pg.wait_for_timeout(1000)
                await pg.evaluate(CLASSE); await pg.evaluate(PLANIF); await pg.evaluate(SEQ)
                await pg.goto('about:blank'); await pg.goto(URL + '#journaux/jx1'); await pg.wait_for_timeout(1000)
                print(nom, flush=True)
                await pg.locator('[data-act=link-atelier]').first.click(); await mesurer(pg, f'{nom}, cahier journal', vw)
                await pg.goto(URL + '#planification/plx'); await pg.wait_for_timeout(900)
                await pg.locator('[data-act=pl-add]').first.click(); await mesurer(pg, f'{nom}, planification', vw)
                await pg.goto(URL + '#sequences/sq1'); await pg.wait_for_timeout(900)
                await pg.locator('[data-act=se-add]').first.click(); await mesurer(pg, f'{nom}, séquence', vw)
                await pg.goto(URL + '#progressions'); await pg.wait_for_timeout(1200)
                if await pg.locator('[data-act=prg-per][data-v=P2]').count(): await pg.click('[data-act=prg-per][data-v=P2]'); await pg.wait_for_timeout(500)
                await pg.evaluate(PROGRESSION); await pg.goto('about:blank'); await pg.goto(URL + '#progressions'); await pg.wait_for_timeout(1200)
                if await pg.locator('[data-act=prg-add-at]').count():
                    await pg.locator('[data-act=prg-add-at]').first.click(); await mesurer(pg, f'{nom}, progressions', vw)
                check(not errs, 'aucune erreur JavaScript : ' + ' | '.join(errs))
                await b.close()
    finally:
        srv.terminate()

asyncio.run(main())
