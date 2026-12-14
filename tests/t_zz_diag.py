"""Diagnostic temporaire (moteur de Safari)."""
import asyncio
from playwright.async_api import async_playwright
from common import *
STACK = "(()=>{const o=console.error;console.error=(...a)=>{o.call(console,'STACK',String(a[0]),a[0]&&a[0].stack,new Error().stack)};window.addEventListener('unhandledrejection',e=>o.call(console,'REJ',String(e.reason),e.reason&&e.reason.stack))})()"
async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p)
            await pg.goto(URL); await pg.wait_for_timeout(800); await pg.evaluate(STACK)
            print('idb blob :', await pg.evaluate("""new Promise(r=>{const q=indexedDB.open('diag',1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>{try{const t=q.result.transaction('s','readwrite');t.objectStore('s').put(new Blob(['abc']),'k');t.oncomplete=()=>r('ok');t.onerror=()=>r('erreur '+(t.error&&t.error.name));t.onabort=()=>r('abort '+(t.error&&t.error.name+' '+t.error.message))}catch(e){r('exception '+e)}}})"""))
            print('createImageBitmap :', await pg.evaluate("typeof createImageBitmap"), '| OffscreenCanvas :', await pg.evaluate("typeof OffscreenCanvas"))
            await pg.goto(URL + '#ateliers'); await pg.wait_for_timeout(800); await pg.evaluate(STACK)
            async with pg.expect_file_chooser() as fc: await pg.click('[data-act=pick]')
            await (await fc.value).set_files([str(FIX / 'MS_boite_a_compter_maths.pdf')])
            await pg.wait_for_timeout(6000)
            print('tuiles :', await pg.evaluate("document.querySelectorAll('.tile').length"), '| toast :', await pg.inner_text('#toast'))
            await pg.goto(URL + '#reglages'); await pg.wait_for_timeout(1200)
            print('g-block :', await pg.locator('.g-block').count(), '| bouton :', await pg.locator('[data-act=g-login]').count(), await pg.locator('[data-act=g-login]').first.is_visible() if await pg.locator('[data-act=g-login]').count() else '-')
            print('protocole :', await pg.evaluate("location.protocol+' '+location.hostname"), '| subtle :', await pg.evaluate("!!(window.crypto&&crypto.subtle)"), '| secure :', await pg.evaluate("window.isSecureContext"))
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
