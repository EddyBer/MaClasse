"""Sauvegarde automatique hebdomadaire dans le dossier de stockage : première sauvegarde, délai d'une
semaine, bouton « maintenant », 8 dernières gardées, contenu restaurable."""
import asyncio, datetime
from playwright.async_api import async_playwright
from common import *
from donnees import CLASSE

AUTO = "async()=>{const root=await navigator.storage.getDirectory();try{let d=await root.getDirectoryHandle('Partage-ecole');for(const n of ['Sauvegardes','Automatiques'])d=await d.getDirectoryHandle(n);const out=[];for await(const [n] of d.entries())out.push(n);return out.sort()}catch(e){return []}}"

async def main():
    if not CHROMIUM:
        # le dossier de l'ordinateur n'existe pas sur iPad ; la sauvegarde dans OneDrive est vérifiée par t_onedrive_direct.py
        print('sans objet avec ce moteur : dossier de l’ordinateur indisponible'); return
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p)
            t0 = datetime.datetime(2026, 12, 14, 9, 0)
            await pg.clock.set_fixed_time(t0)
            await pg.goto(URL); await pg.wait_for_timeout(1000); await pg.evaluate(CLASSE)
            await pg.goto('about:blank'); await pg.goto(URL + '#reglages'); await pg.wait_for_timeout(1000)
            await pg.click('[data-act=disk-choose]'); await pg.wait_for_timeout(1500)
            if await pg.locator('dialog[open] [data-v]').count(): await pg.locator('dialog[open] [data-v]').last.click()
            await pg.wait_for_timeout(9000)
            files = await pg.evaluate(AUTO)
            check(len(files) == 1 and files[0].startswith('Sauvegarde du 2026-12-14'), f'première sauvegarde automatique après la connexion du dossier {files}')
            # une semaine ne s'est pas écoulée : pas de nouvelle sauvegarde
            await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(7000)
            check(len(await pg.evaluate(AUTO)) == 1, 'pas de nouvelle sauvegarde avant une semaine')
            # 8 jours plus tard
            await pg.clock.set_fixed_time(t0 + datetime.timedelta(days=8))
            await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(7000)
            files = await pg.evaluate(AUTO)
            check(len(files) == 2 and any('2026-12-22' in f for f in files), f'nouvelle sauvegarde une semaine plus tard {files}')
            # bouton « maintenant », plusieurs fois : seules les 8 dernières restent
            await pg.goto(URL + '#reglages'); await pg.wait_for_timeout(800)
            for i in range(9):
                await pg.clock.set_fixed_time(t0 + datetime.timedelta(days=9, minutes=i))
                await pg.click('[data-act=auto-now]'); await pg.wait_for_timeout(900)
            files = await pg.evaluate(AUTO)
            check(len(files) == 8 and files[-1].endswith('09h08.zip'), f'les 8 dernières sont gardées ({len(files)})')
            check('Dernière' in await pg.inner_text('#disk-sec'), 'date de la dernière sauvegarde affichée')
            # la sauvegarde se relit avec « Restaurer une sauvegarde »
            data = await pg.evaluate("""async(n)=>{const root=await navigator.storage.getDirectory();let d=await root.getDirectoryHandle('Partage-ecole');for(const x of ['Sauvegardes','Automatiques'])d=await d.getDirectoryHandle(x);
              const f=await (await d.getFileHandle(n)).getFile();return {size:f.size, buf:Array.from(new Uint8Array(await f.arrayBuffer()))}}""", files[-1])
            check(data['size'] > 500, f"fichier .zip non vide ({data['size']} octets)")
            async with pg.expect_file_chooser() as fc: await pg.click('[data-act=backup-import]')
            path = OUT / 'sauvegarde-auto.zip'; path.write_bytes(bytes(data['buf']))
            await (await fc.value).set_files(str(path)); await pg.wait_for_timeout(800)
            q = await pg.inner_text('#dlg2')
            check('cahier journal' in q, 'la sauvegarde automatique est reconnue par « Restaurer »')
            await pg.click('#dlg2 [data-v=""]')
            # option désactivable
            await pg.uncheck('[data-diskopt=autoSauvegarde]'); await pg.wait_for_timeout(300)
            await pg.clock.set_fixed_time(t0 + datetime.timedelta(days=30))
            await pg.evaluate("document.dispatchEvent(new Event('visibilitychange'))"); await pg.wait_for_timeout(7000)
            check(len(await pg.evaluate(AUTO)) == 8, 'option décochée : plus de sauvegarde automatique')
            check(not errs, 'aucune erreur JavaScript : ' + '; '.join(errs))
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
