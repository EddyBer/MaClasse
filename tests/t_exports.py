"""Exports PDF : cahier journal (pastilles, hachures), programmation et progressions (couleurs des domaines),
planification (grille + matériel). Les PDF produits sont rangés dans tests/sortie/."""
import asyncio, subprocess
from playwright.async_api import async_playwright
from common import *
from donnees import CLASSE, PROGRESSION, PLANIF

async def pdf(pg, nom):
    await pg.wait_for_timeout(400)
    h = await pg.inner_html('#print-root')   # à lire avant : l'impression vide la zone ensuite
    if CHROMIUM: await pg.pdf(path=str(OUT / f'{nom}.pdf'), prefer_css_page_size=True, print_background=True)
    return h

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p)
            await pg.goto(URL); await pg.wait_for_timeout(1200)
            an = await pg.evaluate(CLASSE); await pg.evaluate(PLANIF)
            await pg.goto(URL + '#progressions'); await pg.wait_for_timeout(1000)
            await pg.click('[data-act=prg-per][data-v=P2]'); await pg.wait_for_timeout(800)
            await pg.evaluate(PROGRESSION)
            await pg.goto('about:blank'); await pg.goto(URL + '#journaux/jx1'); await pg.wait_for_timeout(1500)
            await pg.click('[data-act=j-print]'); h = await pdf(pg, 'cahier-journal')
            check('jx-pill' in h and 'jx-pt' in h, 'cahier journal : pastilles de niveau')
            check('jx-pause' in h and 'Pause méridienne' in h, 'cahier journal : récréation et pause méridienne hachurées')
            await pg.evaluate(f"location.hash='#programmation/{an}'"); await pg.wait_for_timeout(1000)
            await pg.click('[data-act=pg-export]'); await pg.wait_for_timeout(300); await pg.click('[data-act=pe-pdf]')
            h = await pdf(pg, 'programmation')
            check('pg-dom' in h and '#F2B8C6' in h.upper(), 'programmation : couleur portée par le domaine')
            await pg.evaluate("location.hash='#progressions'"); await pg.wait_for_timeout(1000)
            await pg.click('[data-act=prg-per][data-v=P2]'); await pg.wait_for_timeout(500)
            await pg.click('[data-act=prg-export]'); await pg.check('input[name=px][value=tous]'); await pg.click('[data-act=px-pdf]')
            h = await pdf(pg, 'progressions')
            check('Objectifs' in h and 'Comptines' in h, 'progressions : objectifs, activités et zones du bas')
            await pg.goto(URL + '#planification/plx'); await pg.wait_for_timeout(1500)
            await pg.click('[data-act=pl-pdf]'); h = await pdf(pg, 'planification')
            check('pa-e' in h and 'Matériel de la semaine' in h and 'ATSEM' in h, 'planification : grille, encadrement, page matériel')
            if CHROMIUM:
              n = int(subprocess.run(['python3', '-c', f"import re;print(len(re.findall(rb'/Type\\s*/Page[^s]', open(r'{OUT / 'planification.pdf'}','rb').read())))"], capture_output=True, text=True).stdout or 0)
              check(n == 2, f'planification sur 2 pages ({n})')
            check(not errs, 'aucune erreur JavaScript : ' + '; '.join(errs))
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
