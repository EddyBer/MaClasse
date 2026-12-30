"""Page d'aide : présente sur le site, captures toutes chargées, sommaire complet, lien depuis l'application."""
import asyncio
from playwright.async_api import async_playwright
from common import *

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p)
            await pg.goto(URL); await pg.wait_for_timeout(1200)
            href = await pg.get_attribute('#help-link', 'href')
            check(href == 'aide/index.html', f'lien « Aide et guide » dans le menu ({href})')
            async with pg.context.expect_page() as np: await pg.click('#help-link')
            aide = await np.value; await aide.wait_for_load_state('load')
            check('guide d’utilisation' in (await aide.title()), 'la page d’aide s’ouvre dans un nouvel onglet')
            imgs = await aide.eval_on_selector_all('figure img', 'els=>els.map(i=>i.getAttribute("src"))')
            for i in range(len(imgs)): await aide.locator('figure img').nth(i).scroll_into_view_if_needed()
            await aide.wait_for_timeout(800)
            ko = await aide.eval_on_selector_all('figure img', 'els=>els.filter(i=>!(i.complete&&i.naturalWidth>0)).map(i=>i.getAttribute("src"))')
            check(len(imgs) >= 25 and not ko, f'{len(imgs)} captures chargées {ko}')
            ids = await aide.eval_on_selector_all('nav.toc a', 'els=>els.map(a=>a.getAttribute("href").slice(1))')
            manquants = [i for i in ids if not await aide.locator(f'section#{i}').count()]
            check(len(ids) >= 18 and not manquants, f'sommaire : {len(ids)} rubriques, toutes présentes {manquants}')
            await aide.locator('figure img').first.click(); await aide.wait_for_timeout(300)
            check(await aide.is_visible('#zoom img'), 'une capture s’agrandit au clic')
            await aide.keyboard.press('Escape'); await aide.wait_for_timeout(200)
            check(not await aide.is_visible('#zoom'), 'Échap ferme l’agrandissement')
            await aide.set_viewport_size({'width': 390, 'height': 844}); await aide.wait_for_timeout(300)
            w = await aide.evaluate('document.documentElement.scrollWidth')
            check(w <= 392, f'pas de défilement horizontal sur téléphone ({w} px)')
            await pg.goto(URL + '#reglages'); await pg.wait_for_timeout(800)
            check(await pg.locator('a:has-text("Aide et guide d’utilisation")').count() == 1, 'lien vers l’aide dans les réglages')
            check(not errs, 'aucune erreur JavaScript : ' + ' | '.join(errs))
            await b.close()
    finally:
        srv.terminate()

asyncio.run(main())
