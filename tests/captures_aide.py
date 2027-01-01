"""Captures d'écran de la page d'aide (aide/captures/*.webp), faites sur une classe d'exemple
(prénoms fictifs, fiches générées). Lancer après build.py :  python3 tests/captures_aide.py"""
import asyncio, datetime, io, os, pathlib, tempfile
from PIL import Image
from playwright.async_api import async_playwright
from common import *
from donnees import CLASSE, PLANIF, PROGRESSION, ELEVES, SEED_ELEVES

CAP = HERE.parent / 'aide' / 'captures'; CAP.mkdir(parents=True, exist_ok=True)
IDB = """async([store, fn])=>{const db=await new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result)});
 const all=await new Promise(r=>{const q=db.transaction(store).objectStore(store).getAll();q.onsuccess=()=>r(q.result)});
 const out=(new Function('all', fn))(all);
 for (const v of out||[]) await new Promise(r=>{const t=db.transaction(store,'readwrite');t.objectStore(store).put(v);t.oncomplete=r});}"""
EXTRA = r"""async()=>{const db=await new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result)});
 const st=await new Promise(r=>{const q=db.transaction('meta').objectStore('meta').get('settings');q.onsuccess=()=>r(q.result)});
 const an=st.annees[0].id; const put=(s,v)=>new Promise(r=>{const t=db.transaction(s,'readwrite');t.objectStore(s).put(v);t.oncomplete=r});
 await put('sequences',{id:'sq1',titre:'Modeler et façonner',commentaire:'Objectif : affiner le geste et nommer les formes.',domaine:'Activités artistiques',niveaux:['PS','MS'],annees:[an],periodes:['P2'],seances:[{id:'s1',titre:'Découvrir la pâte',commentaire:'Manipulation libre, vocabulaire : rouler, aplatir, pincer.',ateliers:[{atelierId:'a1',niveau:'PS'}]},{id:'s2',titre:'Boudins et boules',commentaire:'Reproduire un modèle simple.',ateliers:[{atelierId:'a1',niveau:'MS'},{atelierId:'a4',niveau:'PS'}]}],createdAt:1,updatedAt:1});
 await put('sequences',{id:'sq2',titre:'Les contes de randonnée',commentaire:'',domaine:'Langage oral et écrit',niveaux:['MS','GS'],annees:[an],periodes:['P2'],seances:[{id:'s3',titre:'Écouter et raconter',commentaire:'',ateliers:[{atelierId:'a5',niveau:'MS'}]}],createdAt:1,updatedAt:1});
 await put('sequences',{id:'sq3',titre:'Les nombres jusqu’à 6',commentaire:'',domaine:'Premiers outils mathématiques',niveaux:['MS'],annees:[an],periodes:['P2'],seances:[{id:'s4',titre:'Dénombrer',commentaire:'',ateliers:[]}],createdAt:1,updatedAt:1});
 const kids=await new Promise(r=>{const q=db.transaction('meta').objectStore('meta').get('eleves');q.onsuccess=()=>r(q.result)});
 const nais=['2023-12-08','2022-12-12','2023-01-05','2022-03-14','2023-05-02','2022-12-17','2021-12-21','2021-02-11'];
 kids.list.forEach((k,i)=>{ if(i<nais.length) k.naissance = i<6 ? nais[i].replace(/^(\d{4})/, (y)=>String(+y + (k.niveau==='PS'?0:k.niveau==='MS'?-1:-2))) : nais[i]; });
 await put('meta',kids);
 st.liens=[{titre:'Éduscol maternelle',url:'https://eduscol.education.fr/'},{titre:'Calendrier scolaire',url:'https://www.education.gouv.fr/calendrier-scolaire-100148'}];
 await put('meta',st);
}"""

FICHES = [('PS_pate_a_modeler_formes', 'Pâte à modeler', 'Boudins, boules et galettes', '#F5BCAE'),
          ('MS_boites_a_compter', 'Boîtes à compter', 'Dénombrer jusqu’à 6', '#B7DFC6'),
          ('GS_prenom_cursive', 'Mon prénom en cursive', 'Graphisme et écriture', '#BBCFF4'),
          ('PS_imagier_ferme', 'Imagier de la ferme', 'Vocabulaire', '#F5BCAE'),
          ('MS_roule_galette', 'Roule galette', 'Raconter avec des marottes', '#B7DFC6'),
          ('GS_syllabes', 'Frapper les syllabes', 'Phonologie', '#BBCFF4'),
          ('MS_formes_geometriques', 'Rond, carré, triangle', 'Formes et grandeurs', '#B7DFC6'),
          ('PS_parcours_equilibre', 'Parcours d’équilibre', 'Activités physiques', '#F5BCAE')]

def fiches(dossier):
    from reportlab.lib.pagesizes import A4
    from reportlab.pdfgen import canvas
    out = []
    for nom, titre, sous, col in FICHES:
        f = dossier / f'{nom}.pdf'; c = canvas.Canvas(str(f), pagesize=A4); w, h = A4
        c.setFillColor(col); c.roundRect(40, h - 170, w - 80, 120, 18, fill=1, stroke=0)
        c.setFillColor('#2F3A55'); c.setFont('Helvetica-Bold', 30); c.drawString(70, h - 105, titre)
        c.setFont('Helvetica', 16); c.drawString(70, h - 140, sous)
        c.setStrokeColor('#C9C1B3'); c.setLineWidth(2)
        for i in range(4):
            x = 60 + (i % 2) * 250; y = h - 440 - (i // 2) * 260
            c.setFillColor(['#FDF3E1', '#EAF4EE', '#EAF0FB', '#FBEDEA'][i]); c.roundRect(x, y, 220, 230, 14, fill=1, stroke=1)
            c.setFillColor(col); c.circle(x + 110, y + 125, 50 - i * 6, fill=1, stroke=0)
        c.setFillColor('#2F3A55'); c.setFont('Helvetica', 12); c.drawString(60, 60, 'Fiche d’exemple – Ma classe')
        c.showPage(); c.save(); out.append(str(f))
    return out

async def shot(pg, nom, sel=None, full=False, clip=None):
    png = await (pg.locator(sel).first.screenshot() if sel else pg.screenshot(full_page=full, clip=clip))
    im = Image.open(io.BytesIO(png)).convert('RGB')
    if im.width > 1600: im = im.resize((1600, round(im.height * 1600 / im.width)), Image.LANCZOS)
    im.save(CAP / f'{nom}.webp', 'WEBP', quality=80, method=6)
    print('capture :', nom, im.size, flush=True)

async def apercu_impression(pg, nom, sel='#print-root'):
    """Affiche ce qui partirait à l'impression (export PDF) à la place de l'application, puis capture."""
    await pg.wait_for_timeout(300)
    await pg.add_style_tag(content='body.cap-print .app{display:none!important} body.cap-print #print-root{display:block!important;background:#fff;padding:24px}')
    await pg.evaluate("document.body.classList.add('cap-print')")
    await pg.wait_for_timeout(300)
    await shot(pg, nom, sel)
    await pg.evaluate("document.body.classList.remove('cap-print')")

async def main():
    srv = server(); tmp = pathlib.Path(tempfile.mkdtemp())
    try:
        async with async_playwright() as p:
            b = await (p.chromium.launch(executable_path=CHROME, args=['--lang=fr-FR'], env={**os.environ, 'LANG': 'fr_FR.UTF-8', 'LANGUAGE': 'fr_FR'}) if CHROME else p.chromium.launch(args=['--lang=fr-FR']))
            ctx = await b.new_context(viewport={'width': 1366, 'height': 900}, locale='fr-FR', device_scale_factor=1)
            await ctx.add_init_script(INIT)
            await ctx.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='#toast{display:none!important}';document.head.appendChild(s)})")
            pg = await ctx.new_page(); pg.on('dialog', lambda d: asyncio.ensure_future(d.accept()))
            pg.on('pageerror', lambda e: print('erreur de page :', e))
            await pg.clock.install(time=datetime.datetime(2026, 12, 8, 9, 40))
            await pg.goto(URL); await pg.wait_for_timeout(1500)
            await pg.evaluate(CLASSE); await pg.evaluate(PLANIF); await pg.evaluate(SEED_ELEVES, ELEVES); await pg.evaluate(EXTRA)
            await pg.goto('about:blank'); await pg.goto(URL + '#progressions'); await pg.wait_for_timeout(1200)
            await pg.click('[data-act=prg-per][data-v=P2]') if await pg.locator('[data-act=prg-per][data-v=P2]').count() else None
            await pg.wait_for_timeout(600); await pg.evaluate(PROGRESSION)
            # fiches PDF importées dans les ateliers (aperçus)
            await pg.goto('about:blank'); await pg.goto(URL + '#ateliers'); await pg.wait_for_timeout(1000)
            async with pg.expect_file_chooser() as fc: await pg.click('[data-act=pick]')
            await (await fc.value).set_files(fiches(tmp))
            await pg.wait_for_function("document.querySelectorAll('.tile img').length>=8", timeout=60000); await pg.wait_for_timeout(800)
            # rattache les aperçus aux ateliers du jeu d'essai
            await pg.evaluate(IDB, ['ateliers', """const by=(s)=>all.find(a=>a.fileName&&a.fileName.startsWith(s));
              const m={a1:'PS_pate',a2:'MS_boites',a3:'GS_prenom',a4:'PS_imagier',a5:'MS_roule',a6:'GS_syll'}; const out=[];
              for (const [id,pre] of Object.entries(m)) { const a=all.find(x=>x.id===id), f=by(pre); if(a&&f){ a.thumb=f.thumb; a.fileId=f.fileId; a.fileName=f.fileName; a.fileKind=f.fileKind; a.domaine=f.domaine||a.domaine; out.push(a); f.__del=1; } }
              return out;"""])
            await pg.evaluate("""async()=>{const db=await new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result)});
              const all=await new Promise(r=>{const q=db.transaction('ateliers').objectStore('ateliers').getAll();q.onsuccess=()=>r(q.result)});
              const keep=new Set(all.filter(a=>['a1','a2','a3','a4','a5','a6'].includes(a.id)).map(a=>a.fileName));
              for (const a of all) if (!['a1','a2','a3','a4','a5','a6'].includes(a.id) && keep.has(a.fileName)) await new Promise(r=>{const t=db.transaction('ateliers','readwrite');t.objectStore('ateliers').delete(a.id);t.oncomplete=r});}""")
            await pg.goto('about:blank')

            # sous-domaines des ateliers et de la séquence d'exemple
            await pg.goto(URL); await pg.wait_for_timeout(800)
            await pg.evaluate(IDB, ['ateliers', """const m={a1:['Activités artistiques',['Arts visuels']],a2:['Premiers outils mathématiques',['Découvrir les nombres','Utiliser les nombres pour résoudre des problèmes']],a3:['Langage oral et écrit',['Passer de l’oral à l’écrit : se préparer à apprendre à écrire']],a4:['Langage oral et écrit',['Acquérir le langage oral']],a5:['Langage oral et écrit',['Acquérir le langage oral','Passer de l’oral à l’écrit : se préparer à apprendre à lire']],a6:['Langage oral et écrit',['Passer de l’oral à l’écrit : se préparer à apprendre à lire']]};
              return all.filter(a=>m[a.id]).map(a=>{[a.domaine,a.sousDomaines]=m[a.id];return a;});"""])
            await pg.evaluate(IDB, ['sequences', "return all.filter(q=>q.id==='sq1').map(q=>{q.sousDomaines=['Arts visuels'];return q;});"])
            await pg.goto('about:blank')

            async def va(h, t=900):
                await pg.goto(URL + h); await pg.wait_for_timeout(t)

            # Accueil
            await va('#accueil', 1200); await shot(pg, 'accueil')
            # Mode journée
            await pg.click('a:has-text("Mode journée")'); await pg.wait_for_timeout(1000); await shot(pg, 'journee')
            await pg.click('[data-act=jn-quit]'); await pg.wait_for_timeout(400)
            # Période
            await va('#periode', 1000); await shot(pg, 'periode')
            # Emploi du temps : le vendredi a sa propre journée (bibliothèque), domaine précisé
            await va('#edt', 1000); await pg.click('[data-act=edt-perso][data-wd="5"]'); await pg.wait_for_timeout(900)
            row = pg.locator('#jr-editor tr').filter(has=pg.locator('textarea[data-f=moment]')).nth(5)
            await row.locator('textarea[data-f=moment]').fill('Bibliothèque'); await row.locator('textarea').nth(1).fill('Emprunt de livres à la BCD'); await pg.wait_for_timeout(900)
            await shot(pg, 'edt-journee-jour')
            await va('#edt', 1000)
            async def creneau(wd, texte): await pg.locator(f'.edt-b[data-wd="{wd}"]:has-text("{texte}")').first.click(); await pg.wait_for_timeout(500)
            async def garder(): await pg.click('[data-act=edt-save]'); await pg.wait_for_timeout(900)
            await creneau(5, 'Bibliothèque'); await pg.click('#dlg .dom[data-k=langage]'); await garder()
            await pg.evaluate("document.documentElement.style.scrollBehavior='auto'")
            await creneau(1, '09:20 –')
            for niv, tx, doms, mod, note in [('PS', 'Pâte à modeler : boudins et boules', ['arts'], 'atsem', ''), ('MS', 'Boîtes à compter', ['maths'], 'dirige', 'Table ronde, groupe de 6'), ('GS', 'Écrire son prénom et se repérer sur la ligne', ['langage', 'reperes'], 'autonomie', '')]:
                z = pg.locator(f'#dlg .edt-zone[data-zone={niv}]'); await z.locator('[data-tx]').fill(tx); await z.locator('[data-note]').fill(note)
                for k in doms: await z.locator(f'.dom[data-k={k}]').click()
                await z.locator(f'.mod[data-k={mod}]').click()
            await pg.click('#dlg .edt-coul[data-h="#BFE3C4"]')
            await pg.evaluate("document.querySelector('#dlg .dlg-body').scrollTop=0"); await pg.wait_for_timeout(200)
            await shot(pg, 'edt-modifier', '#dlg'); await garder()
            # domaines et sous-domaines pour les 3 niveaux, puis un ajout pour les GS
            await creneau(1, 'Lecture offerte'); tous = pg.locator('#dlg .edt-dm[data-dm=tous]'); gs = pg.locator('#dlg .edt-dm[data-dm=GS]')
            await tous.locator('.dom[data-k=langage]').click(); await tous.locator('.sd').nth(0).click(); await tous.locator('.sd').nth(1).click()
            await pg.click('#dlg .edt-plus[data-plus=GS] summary'); await gs.locator('.sd').nth(2).click()
            await pg.set_viewport_size({'width': 1366, 'height': 1500}); await pg.evaluate("document.querySelector('#dlg .edt-tous').scrollIntoView()"); await pg.mouse.move(5, 5); await pg.wait_for_timeout(300)
            await shot(pg, 'edt-domaines', '#dlg'); await pg.set_viewport_size({'width': 1366, 'height': 900}); await garder()
            for wd, tx, h in [(1, 'Accueil', '#CFC6F0'), (1, 'Regroupement', '#CFC6F0'), (1, '10:35 –', '#F7CFA0'), (1, 'Lecture offerte', '#F2B8C6'), (1, '13:20 –', '#B8D8F2'), (1, '15:30 –', '#BFE3C4'),
                              (5, 'Accueil', '#CFC6F0'), (5, 'Regroupement', '#CFC6F0'), (5, '09:20 –', '#BFE3C4'), (5, '10:35 –', '#F7CFA0'), (5, 'Bibliothèque', '#F1DE9A'), (5, '13:20 –', '#B8D8F2'), (5, '15:30 –', '#BFE3C4')]:
                await creneau(wd, tx); await pg.click(f'#dlg .edt-coul[data-h="{h}"]'); await garder()
            await pg.click('[data-act=edt-fuse]'); await pg.wait_for_timeout(900)
            await pg.mouse.move(5, 5); await pg.evaluate('window.scrollTo(0,0)'); await pg.wait_for_timeout(200); await shot(pg, 'edt', full=True)
            await pg.click('[data-act=edt-print]'); await apercu_impression(pg, 'edt-export')
            # Ateliers
            await va('#ateliers'); await shot(pg, 'ateliers')
            await shot(pg, 'ateliers-filtres', '.filters')
            await pg.select_option('#af-domaine', 'Langage oral et écrit'); await pg.wait_for_timeout(300)
            for z in (0, 1): await pg.locator('#af-sous .toggle').nth(z).click(); await pg.wait_for_timeout(200)
            await pg.mouse.move(5, 5); await shot(pg, 'ateliers-sous-domaines')
            await pg.click('#af-sous [data-act=sd-vide]'); await pg.select_option('#af-domaine', ''); await pg.wait_for_timeout(300)
            await pg.click('.tile:has-text("Pâte à modeler")'); await pg.wait_for_timeout(1500); await shot(pg, 'atelier-fiche', '#dlg')
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
            # Plusieurs fiches, corbeille, cahier pour remplaçant
            await va('#ateliers'); await pg.click('[data-act=lot-on]')
            for i in ('a4', 'a5', 'a6'): await pg.click(f'.tile[data-id={i}]')
            await pg.mouse.move(5, 5); await shot(pg, 'ateliers-plusieurs')
            await pg.click('[data-act=lot-modif]'); await pg.wait_for_timeout(300); await pg.locator('.lot-g[data-k=sousDomaines] .toggle').first.click(); await pg.locator('.lot-g[data-k=periodes] .toggle').nth(1).click()
            await shot(pg, 'ateliers-modifier', '#dlg'); await pg.keyboard.press('Escape'); await pg.click('[data-act=lot-fin]')
            await va('#annee', 900); await pg.fill('#ps-txt', 'Tom 12/03/2024\nJade 05/07/2024'); await pg.click('[data-act=ps-nv-add]'); await pg.wait_for_timeout(300); await shot(pg, 'nouvelle-annee', '#main' if await pg.locator('#main').count() else 'main')
            await pg.evaluate(IDB, ['corbeille', """return [{id:'k1',type:'Atelier',titre:'Loto des couleurs',objets:[],refs:[],fichiers:[],supprimeLe:Date.now()-2*864e5,updatedAt:1},{id:'k2',type:'Séquence',titre:'Les saisons',objets:[],refs:[],fichiers:[],supprimeLe:Date.now()-9*864e5,updatedAt:1}]"""])
            await pg.goto('about:blank'); await va('#corbeille', 1200); await shot(pg, 'corbeille', clip={'x': 0, 'y': 0, 'width': 1366, 'height': 420})
            await pg.click('[data-act=co-vider]'); await pg.wait_for_timeout(500)
            await va('#remplacant/2026-12-08', 1000); await pg.select_option('#rp-n', '2')
            for k, v in {'contacts': 'ATSEM : Claire, présente toute la journée', 'arrivee': 'Accueil dans la classe dès 8 h 20. Sortie au portail à 16 h 30.', 'habitudes': 'Le responsable du jour distribue les étiquettes. Petite cloche pour le retour au calme.'}.items(): await pg.fill(f'[data-rpt={k}]', v)
            await pg.mouse.move(5, 5); await shot(pg, 'remplacant', full=True)
            # Programmation et progressions
            await va('#programmation', 1200); await shot(pg, 'programmation')
            await va('#progressions', 1200)
            if await pg.locator('[data-act=prg-dom][data-v=monde]').count(): await pg.click('[data-act=prg-dom][data-v=monde]'); await pg.wait_for_timeout(600)
            await shot(pg, 'progressions')
            # Séquences
            await va('#sequences/sq1', 1000); await shot(pg, 'sequences')
            # Cahiers journaux
            await va('#journaux/jx1', 1200); await shot(pg, 'journal')
            if await pg.locator('.jr-plan').count(): await shot(pg, 'journal-bandeau', '.jr-plan')
            await pg.click('[data-act=j-new]'); await pg.wait_for_timeout(500); await shot(pg, 'journal-nouveau', '#dlg')
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
            await pg.click('[data-act=j-print]'); await apercu_impression(pg, 'journal-export')
            # Planification
            await va('#planification/plx', 1200); await shot(pg, 'planification')
            await pg.locator('#pl-editor .pchip [data-act=pl-copier]').first.click(); await pg.wait_for_timeout(300)
            for i in (1, 2): await pg.locator('#dlg [data-cible]:not([disabled])').nth(i).click()
            await pg.wait_for_timeout(200); await shot(pg, 'planification-copier', '#dlg'); await pg.click('#dlg [data-act=close]'); await pg.wait_for_timeout(300)
            await pg.locator('tr[data-tid]').first.locator('td.pc').nth(1).locator('[data-act=pl-add]').click(); await pg.wait_for_timeout(600)
            await shot(pg, 'planification-ajout', '#dlg2'); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
            await pg.click('[data-act=pl-pdf]'); await pg.wait_for_timeout(1500)
            if await pg.locator('#print-root *').count(): await apercu_impression(pg, 'planification-export')
            # Matériel
            await va('#materiel/2026-12-07/atelier', 1000); await shot(pg, 'materiel-atelier')
            await pg.locator('.mt-ck').nth(0).click(); await pg.locator('.mt-ck').nth(1).click(); await pg.wait_for_timeout(300)
            await va('#materiel/2026-12-07/jour/2026-12-08', 1000); await shot(pg, 'materiel-jour')
            # Rotations
            await va('#rotations', 800); await pg.click('[data-act=rot-new]'); await pg.wait_for_timeout(600)
            if await pg.locator('#dlg[open]').count():
                btn = pg.locator('#dlg .btn.primary').last; await btn.click(); await pg.wait_for_timeout(800)
            await shot(pg, 'rotations')
            # Documentation
            await va('#documentation', 800)
            await pg.click('#dc-main [data-act=dc-folder-new]'); await pg.fill('#fd-nom', 'Programmes officiels'); await pg.click('[data-act=fd-go]'); await pg.wait_for_timeout(500)
            async with pg.expect_file_chooser() as fc: await pg.click('[data-act=dc-pick]')
            await (await fc.value).set_files([str(FIX / 'MS_boite_a_compter_maths.pdf'), str(FIX / 'GS_phonologie_syllabes.docx')]); await pg.wait_for_timeout(2500)
            await shot(pg, 'documentation')
            # Élèves et étiquettes
            await va('#etiquettes', 1000)
            for tab, nom in [('eleves', 'etiquettes-eleves'), ('etiquette', 'etiquettes-reglages'), ('planches', 'etiquettes-planches')]:
                t = pg.locator(f'[data-act=lb-tab][data-tab={tab}]')
                if await t.count(): await t.click(); await pg.wait_for_timeout(900); await shot(pg, nom)
            await pg.click('[data-act=lb-print]'); await pg.wait_for_timeout(1500); await apercu_impression(pg, 'etiquettes-export', '#print-root .lb-page')
            # Plan de classe
            await va('#plan', 900); await pg.click('[data-act=pl-new]'); await pg.wait_for_timeout(600)
            for k in ['regroupement', 'lecture', 'table', 'table', 'table', 'table', 'table', 'table', 'table-hexa', 'table-ronde', 'bureau', 'tableau', 'porte']:
                await pg.click(f'[data-add="{k}"]'); await pg.wait_for_timeout(300)
            await pg.wait_for_timeout(1200)
            await pg.evaluate(IDB, ['plans', """const p=all[0]; const pos={regroupement:[30,30],lecture:[30,480],'table-hexa':[300,500],'table-ronde':[520,520],bureau:[730,600],tableau:[350,10],porte:[800,0]};
              const tp=[[360,110],[560,110],[360,250],[560,250],[360,390],[560,390]]; let t=0;
              for (const e of p.elements){ e.rot=0; if(e.k==='table'){ [e.x,e.y]=tp[t++]; } else if(pos[e.k]){ [e.x,e.y]=pos[e.k]; } } p.eleves=[]; p.nom='Classe des étoiles'; return [p];"""])
            await pg.goto('about:blank'); await va('#plan', 1200)
            if await pg.locator('[data-act=pl-unsel]').count(): await pg.click('[data-act=pl-unsel]')
            await pg.evaluate(IDB, ['plans', """const p=all[0]; p.taille=18; for (const e of p.elements) if (e.k==='regroupement'){ e.w=300; e.h=400; } return [p];"""]); await pg.goto('about:blank'); await va('#plan', 1200)
            bb = await pg.locator('#pl-svg text').filter(has_text='Coin regroupement').first.bounding_box(); await pg.mouse.click(bb['x'] + 20, bb['y'] + 8); await pg.wait_for_timeout(300)
            if await pg.locator('[data-act=pl-coin]').count(): await pg.click('[data-act=pl-coin]'); await pg.wait_for_timeout(5000)
            if await pg.locator('[data-act=pl-unsel]').count(): await pg.click('[data-act=pl-unsel]')
            await pg.click('[data-act=pl-auto]'); await pg.wait_for_timeout(1000); await shot(pg, 'plan')
            await pg.click('[data-act=pl-pdf]'); await pg.wait_for_timeout(1200); await apercu_impression(pg, 'plan-export')
            # Réglages
            await va('#reglages', 1000); await shot(pg, 'reglages')
            await pg.locator('.sd-reg summary').first.click(); await pg.wait_for_timeout(300); await shot(pg, 'reglages-sous-domaines', '.set-sec:has(#sd-reglages)')
            await pg.click('.cal-det > summary'); await pg.wait_for_timeout(400)
            await shot(pg, 'reglages-calendrier', 'tr.an-cal')
            await va('#onedrive', 900); await shot(pg, 'onedrive')
            # Mode nuit
            await va('#accueil', 800); await pg.click('#theme-btn'); await pg.wait_for_timeout(600); await shot(pg, 'mode-nuit'); await pg.click('#theme-btn')
            # iPad (format paysage) : mode journée
            await pg.set_viewport_size({'width': 1180, 'height': 820}); await va('#journee/2026-12-08', 1000); await shot(pg, 'ipad-journee')
            await b.close()
    finally:
        srv.terminate()

def dimensions():
    """Recopie la taille de chaque capture dans aide/index.html (la page ne saute pas au chargement)."""
    import re
    page = HERE.parent / 'aide' / 'index.html'; s = page.read_text(encoding='utf-8')
    def f(m):
        im = Image.open(HERE.parent / 'aide' / m.group(1)); return f'<img src="{m.group(1)}" width="{im.width}" height="{im.height}"'
    page.write_text(re.sub(r'<img src="(captures/[^"]+)"(?: width="\d+" height="\d+")?', f, s), encoding='utf-8')

asyncio.run(main())
dimensions()
