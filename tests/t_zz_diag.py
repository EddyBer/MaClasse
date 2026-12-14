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
            CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization, Content-Type'}
            async def h(route):
                print('  requête interceptée :', route.request.method, route.request.url)
                await route.fulfill(status=200, headers=CORS, body=b'{"ok":1}')
            await pg.context.route('https://dl.fake/**', h)
            for opt in ["{cache:'no-store'}", "{}", "{mode:'cors'}"]:
                r = await pg.evaluate("async(o)=>{try{const r=await fetch('https://dl.fake/a%20b/index.json', eval('('+o+')'));return r.status+' '+(await r.text())}catch(e){return 'ERREUR '+e}}", opt)
                print('fetch', opt, '->', r)
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
