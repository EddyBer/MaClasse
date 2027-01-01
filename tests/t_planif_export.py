"""Export de la planification : texte lisible (jamais sous 8 points), rien de coupé ni de caché, une page pour une semaine
habituelle, en paysage comme en portrait ; semaine très remplie ; fichier Word."""
import asyncio, re
from playwright.async_api import async_playwright
from common import *
from donnees import CLASSE, PLANIF

PLEIN="""async()=>{const db=await new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result)});const t=db.transaction(['plannings','ateliers'],'readwrite');const S=t.objectStore('plannings'),A=t.objectStore('ateliers');
 const g=(s,k)=>new Promise(r=>{const q=s.get(k);q.onsuccess=()=>r(q.result)});const p=await g(S,'plx');const T=['Reconnaître et nommer les lettres de l’alphabet en capitales d’imprimerie','Loto des animaux de la ferme et de leurs petits','Tracer des lignes verticales à la peinture avec des outils variés','Constituer une collection de 1 à 10 objets','Anticonstitutionnellement-vocabulaire-thématique','Parcours de motricité : ramper, sauter, lancer'];
 for(let i=0;i<6;i++){const a=await g(A,'a'+(i+1));a.titre=T[i];a.materiel=(a.materiel||'Barquettes, pinces, jetons de couleur')+', plateaux individuels, étiquettes des prénoms, feutres effaçables';A.put(a)}
 p.tranches.push({id:'t4',debut:'14:20',fin:'15:00',libelle:'Ateliers de découverte du monde'});let n=0;const E=['atsem','enseignante','autonomie',''];
 for(const tr of p.tranches)for(const d of p.jours)p.cells[tr.id+'|'+d]=['PS','MS','GS'].map((v,i)=>({id:'e'+(n++),atelierId:'a'+(1+(n+i)%6),niveau:v,encadrement:E[(n+i)%4]}));S.put(p);await new Promise(r=>t.oncomplete=r);db.close()}"""
MESURE = """w=>{const r=document.querySelector('#print-root');r.style.width=w+'px';const b=r.getBoundingClientRect();const px=e=>parseFloat(getComputedStyle(e).fontSize)*.75;
 const mots=[];for(const e of r.querySelectorAll('.pl-g .pa-tx b,.pa-enc')){const t=e.firstChild;const g=document.createRange();for(const m of t.data.matchAll(/[^\\s-]+/g)){if(m[0].length>16)continue;g.setStart(t,m.index);g.setEnd(t,m.index+m[0].length);const h=[...g.getClientRects()];if(new Set(h.map(x=>Math.round(x.top))).size>1)mots.push(m[0])}}
 return {droite:Math.max(...[...r.querySelectorAll('.pl-f *')].map(e=>e.getBoundingClientRect().right))-b.left,grille:r.querySelector('.pl-g').getBoundingClientRect().height,mat:r.querySelector('.pl-m').getBoundingClientRect().height,
  titre:Math.min(...[...r.querySelectorAll('.pa-tx')].map(px)),enc:Math.min(...[...r.querySelectorAll('.pa-enc')].map(px)),matiere:Math.min(...[...r.querySelectorAll('.pl-m td')].map(px)),
  coupe:[...r.querySelectorAll('.pa-tx,.pa-e,.pl-f td')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+2).length,mots:[...new Set(mots)]}}"""

async def main():
    srv = server()
    try:
        async with async_playwright() as p:
            b, pg, errs = await newpage(p, 1366, 900)
            await pg.goto(URL); await pg.wait_for_timeout(900); await pg.evaluate(CLASSE); await pg.evaluate(PLANIF)
            for cas in ['habituelle', 'très remplie']:
                if cas != 'habituelle': await pg.evaluate(PLEIN)
                await pg.goto('about:blank'); await pg.goto(URL + '#planification/plx'); await pg.wait_for_timeout(900)
                await pg.evaluate("window.print=()=>{}"); await pg.click('[data-act=pl-pdf]'); await pg.wait_for_timeout(700)
                html = await pg.inner_html('#print-root'); await pg.emulate_media(media='print')
                for f, w, h in [('paysage', 1009, 688), ('portrait', 680, 1016)]:
                    r = await pg.evaluate(MESURE, w); nom = f'semaine {cas}, {f}'
                    check(r['droite'] <= w + 1 and not r['coupe'], f'{nom} : tient en largeur, aucun texte caché ({r})')
                    check(not r['mots'], f'{nom} : aucun mot courant coupé en deux {r["mots"]}')
                    check(r['titre'] >= 8.2 and r['enc'] >= 7.7 and r['matiere'] >= 8.4, f'{nom} : taille lisible (titres {r["titre"]:.1f} pt)')
                    if cas == 'habituelle': check(r['grille'] <= h and r['mat'] <= h and r['titre'] > 9, f'{nom} : la grille sur une page, texte agrandi')
                await pg.evaluate("document.querySelector('#print-root').style.width=''"); await pg.emulate_media(media='null')
                if CHROMIUM:
                    for f in ['landscape', 'portrait']:
                        await pg.evaluate("h=>{document.querySelector('#print-root').innerHTML=h}", html); await pg.add_style_tag(content='@media print{@page{size:A4 %s;margin:14mm 15mm}}' % f)
                        n = len(re.findall(rb'/Type\s*/Page[^s]', await pg.pdf(path=str(OUT / f'planif-{"plein" if cas != "habituelle" else "normal"}-{f}.pdf'), prefer_css_page_size=True, print_background=True)))
                        check(n == 2 if cas == 'habituelle' else n <= 4, f'PDF semaine {cas} {f} : {n} pages (matériel compris)')
                await pg.evaluate("document.querySelector('#print-root').innerHTML=''")
            check('&nbsp;:' in html, 'pas de « : » seul en début de ligne')
            async with pg.expect_download() as dl: await pg.click('[data-act=pl-word]')
            w = open(await (await dl.value).path(), encoding='utf-8').read(); st = w[w.index('<body'):]
            check('var(' not in st and 'calc(' not in st and '§' not in st and re.search(r'\.pl-g \.pa-tx\{font-size:\d+\.\dpt\}', st), 'Word : tailles en points, compréhensibles par Word')
            check(await pg.evaluate("document.querySelector('#print-root').innerHTML===''"), 'rien ne reste dans la zone d’impression')
            check(not errs, 'aucune erreur JavaScript : ' + ' | '.join(errs)); await b.close()
    finally:
        srv.terminate()

asyncio.run(main())
