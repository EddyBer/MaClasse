import asyncio
from playwright.async_api import async_playwright
from common import *
import t_nouvelle_annee as N
JS="""()=>({sw:document.documentElement.scrollWidth,bw:document.body.scrollWidth,iw:innerWidth,el:[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.right+scrollX>innerWidth+1&&r.width>0&&!e.closest('.rail')}).map(e=>e.tagName+'#'+e.id+'.'+e.className+' '+Math.round(e.getBoundingClientRect().right)).slice(0,10),rail:getComputedStyle(document.querySelector('.rail')).overflowX+' '+document.querySelector('.rail').scrollWidth+' '+Math.round(document.querySelector('.rail').getBoundingClientRect().width),dt:[...document.querySelectorAll('details:not([open]) *')].map(e=>Math.round(e.getBoundingClientRect().right)).sort((a,b)=>b-a)[0]})"""
async def main():
    s=server()
    async with async_playwright() as p:
        b,pg,e=await newpage(p,390,800); await N.semer(pg)
        for h in ['#accueil','#ateliers','#corbeille','#reglages','#annee']:
            await N.va(pg,h); print('DIAG',h,await pg.evaluate(JS))
        await b.close()
    s.terminate()
asyncio.run(main())
