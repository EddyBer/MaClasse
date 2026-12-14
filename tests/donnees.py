"""Données d'exemple pour les tests (aucune donnée réelle d'élève)."""
# Classe, ateliers, un cahier journal et une programmation
CLASSE = r"""async()=>{
 const db = await new Promise((r,j)=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result);q.onerror=j;});
 const get=(s,k)=>new Promise(r=>{const q=db.transaction(s).objectStore(s).get(k);q.onsuccess=()=>r(q.result);});
 const put=(s,v)=>new Promise(r=>{const t=db.transaction(s,'readwrite');t.objectStore(s).put(v);t.oncomplete=r;});
 const st = await get('meta','settings'); st.ecole='École Les Tilleuls'; st.enseignant='Mme Martin'; st.classe='Classe PS-MS-GS'; await put('meta',st);
 const an = st.annees[0];
 const A=(id,titre,objectif,niv)=>({id,titre,objectif,niveaux:[niv],domaine:'',type:'',periodes:[],materiel:'',notes:'',tags:[],favori:false,annees:[an.id],fileId:null,fileName:'',fileKind:null,thumb:null,createdAt:1,updatedAt:1});
 for (const a of [A('a1','Pâte à modeler : boudins et boules','Affiner le geste, nommer les formes.','PS'),A('a2','Boîtes à compter jusqu’à 6','Dénombrer une collection, associer au chiffre.','MS'),A('a3','Écrire son prénom en cursive','Enchaîner les lettres sans lever le crayon.','GS'),A('a4','Imagier des animaux de la ferme','','PS'),A('a5','Raconter « Roule galette »','Reformuler une histoire avec les marottes.','MS'),A('a6','Frapper les syllabes des prénoms','','GS')]) await put('ateliers',a);
 const C=(debut,fin,moment,commun,texte,niv)=>{const cells={commun:{texte:commun?texte:'',ateliers:[]}};for(const k of ['TPS','PS','MS','GS'])cells[k]={texte:'',ateliers:[],...((niv||{})[k]||{})};return {id:Math.random().toString(36).slice(2),debut,fin,moment,commun,cells};};
 await put('journaux',{id:'jx1',estModele:false,kind:'grille',date:'2026-12-08',titre:'Semaine de la galette',creneaux:[
  C('08:20','08:50','Accueil',true,'Accueil échelonné, jeux libres et rituel de l’étiquette-prénom. Les GS écrivent la date au tableau.'),
  C('08:50','09:20','Regroupement',true,'Comptine « Les petits poissons » avec gestes · calendrier · météo · présentation des ateliers.'),
  C('09:20','10:05','Ateliers',false,'',{PS:{texte:'Avec l’ATSEM',ateliers:['a1']},MS:{texte:'Avec l’enseignante',ateliers:['a2']},GS:{texte:'En autonomie',ateliers:['a3']}}),
  C('10:05','10:35','Récréation',true,'Récréation · toilettes · collation'),
  C('10:35','11:15','Motricité',true,'Parcours d’équilibre en salle de jeux : poutre, cerceaux, plots.'),
  C('11:15','11:30','Langage',false,'',{PS:{ateliers:['a4']},MS:{ateliers:['a5']},GS:{ateliers:['a6']}}),
  C('13:20','15:00','Après-midi',false,'',{PS:{texte:'Sieste'},MS:{texte:'Temps calme, puis arts : empreintes'},GS:{texte:'Phonologie, puis graphisme : les boucles'}}),
 ],materiel:'Pâte à modeler, boîtes à compter, marottes de « Roule galette ».',bilan:'',demain:'Préparer la galette pour vendredi.',createdAt:1,updatedAt:Date.now()});
 const cells={}; const set=(row,per,niv,seqs)=>{cells[row+'|'+per]={niv,seqs:seqs||[]};};
 set('langage.oral.vocabulaire','P1',{PS:'L’école, le corps',MS:'La rentrée, l’automne',GS:'Les émotions'});
 set('langage.oral.vocabulaire','P2',{PS:'Les vêtements',MS:'La ferme',GS:'Les contes'});
 set('langage.oral.vocabulaire','P3',{PS:'Les aliments',MS:'L’hiver',GS:'Les métiers'});
 set('langage.oral.syntaxe','P1',{PS:'Phrase simple',GS:'Connecteurs « et », « puis »'});
 set('langage.oral.syntaxe','P2',{MS:'« parce que »',GS:'Passé composé'});
 set('langage.lire.phono','P1',{MS:'Écoute des sons',GS:'Syllabes orales'});
 set('langage.lire.phono','P2',{MS:'Syllabes',GS:'Rimes'});
 set('langage.lire.phono','P3',{GS:'Attaque, phonème initial'});
 set('langage.ecrire.geste','P1',{PS:'Traits',GS:'Prénom en capitales'});
 set('langage.ecrire.geste','P2',{MS:'Ronds',GS:'Boucles'});
 set('maths.nombres.quantite','P1',{PS:'Jusqu’à 3',MS:'Jusqu’à 5',GS:'Jusqu’à 10'});
 set('maths.nombres.quantite','P2',{PS:'Comparer',MS:'Jusqu’à 6',GS:'Décomposer 6'});
 set('maths.formes','P2',{MS:'Rond, carré, triangle',GS:'Solides : cube, boule'});
 set('maths.grandeurs.longueur','P3',{MS:'Comparer deux bandes',GS:'Ranger 5 objets'});
 set('monde.vivant.corps','P2',{PS:'Nommer les parties du corps',MS:'Les cinq sens',GS:'Dessiner un bonhomme complet'});
 set('monde.matiere.etats','P3',{PS:'La glace fond',MS:'Changements d’état',GS:'Prévoir puis vérifier'});
 await put('programmations',{id:'pgx',anneeId:an.id,cells,lignes:[],createdAt:1,updatedAt:Date.now()});
 return an.id;
}"""
# Progression de la période 2 (à lancer après avoir ouvert l'onglet Progressions sur P2)
PROGRESSION = r"""async()=>{
 const db = await new Promise((r)=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result);});
 const all=await new Promise(r=>{const q=db.transaction('progressions').objectStore('progressions').getAll();q.onsuccess=()=>r(q.result);});
 const pr=all.find(x=>x.periode==='P2'); const W=pr.semaines.slice().sort((a,b)=>a.lundi.localeCompare(b.lundi)).map(w=>w.id);
 const u=()=>Math.random().toString(36).slice(2);
 const cell=(objs,acts)=>{const o=objs.map(t=>({id:u(),texte:t}));return {objs:o,acts:acts.map(([t,ns,l])=>({id:u(),texte:t,objIds:ns.map(n=>o[n-1].id),liens:l||[]}))};};
 pr.domaines={monde:{
  [W[0]]:{PS:cell(['Nommer les parties du corps'],[['Jacques a dit',[1]]]),MS:cell(['Situer les parties du corps','Reconstituer un bonhomme'],[['Puzzle du corps',[2]]]),GS:cell(['Dessiner un bonhomme complet'],[['Autoportrait au miroir',[1]]])},
  [W[1]]:{PS:cell(['Reconnaître les cinq sens'],[['Boîtes à toucher',[1]]]),MS:cell(['Associer un sens et un organe'],[['Loto des sens',[1]]]),GS:cell(['Classer des sensations','Formuler une hypothèse'],[['Dégustation à l’aveugle',[1,2]]])},
  [W[2]]:{PS:cell(['Observer la glace qui fond'],[['Glaçons colorés',[1]]]),MS:cell(['Décrire un changement d’état'],[['La glace au soleil et à l’ombre',[1]]]),GS:cell(['Prévoir puis vérifier'],[['Fiche d’expérience « Où fond le glaçon ? »',[1]]])}},
  maths:{[W[0]]:{PS:cell(['Dénombrer jusqu’à 3'],[['Paniers de pommes',[1]]]),MS:cell(['Dénombrer jusqu’à 6'],[['Boîtes à compter',[1],['a2']]]),GS:cell(['Décomposer 6'],[['La boîte cachée',[1]]])}}};
 pr.basDom={monde:{comptines:{texte:'« Jean Petit qui danse »',docs:[]},albums:{texte:'Va-t’en, Grand Monstre Vert ! · Petit Glaçon',docs:[]},projet:{texte:'Bonshommes en volume, exposition de fin de période',docs:[]}}};
 await new Promise(r=>{const t=db.transaction('progressions','readwrite');t.objectStore('progressions').put(pr);t.oncomplete=r;});
}"""
# Planification de la semaine du 7 décembre
PLANIF = r"""async()=>{
 const db = await new Promise((r)=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result);});
 const put=(s,v)=>new Promise(r=>{const t=db.transaction(s,'readwrite');t.objectStore(s).put(v);t.oncomplete=r;});
 const get=(s,k)=>new Promise(r=>{const q=db.transaction(s).objectStore(s).get(k);q.onsuccess=()=>r(q.result);});
 for (const [id,m] of [['a1','Pâte à modeler 4 couleurs, rouleaux, emporte-pièces'],['a2','Boîtes 1 à 6, jetons, cartes-nombres'],['a3','Ardoises, feutres effaçables, modèles plastifiés'],['a5','Marottes de « Roule galette », album']]) { const a=await get('ateliers',id); a.materiel=m; await put('ateliers',a); }
 const u=()=>Math.random().toString(36).slice(2);
 const T=[{id:'t1',debut:'09:20',fin:'10:05',libelle:'Ateliers du matin'},{id:'t2',debut:'13:30',fin:'14:15',libelle:'Ateliers MS-GS'},{id:'t3',debut:'15:30',fin:'16:00',libelle:'Ateliers et bilan'}];
 const E=(a,n,e)=>({id:u(),atelierId:a,niveau:n,...(e?{encadrement:e}:{})});
 const cells={'t1|1':[E('a1','PS','atsem'),E('a2','MS','enseignante'),E('a3','GS','autonomie')],'t1|2':[E('a4','PS','autonomie'),E('a1','MS','atsem'),E('a2','GS','enseignante')],'t1|4':[E('a2','PS','enseignante'),E('a6','MS','autonomie'),E('a1','GS','atsem')],'t1|5':[E('a4','PS','atsem'),E('a5','MS','enseignante'),E('a6','GS','autonomie')],
  't2|1':[E('a5','MS','enseignante'),E('a3','GS','autonomie')],'t2|2':[E('a6','GS','enseignante')],'t2|4':[E('a5','tous','')],'t2|5':[E('a2','MS','atsem'),E('a3','GS','autonomie')],'t3|1':[E('a4','tous','autonomie')],'t3|5':[E('a5','tous','')]};
 await put('plannings',{id:'plx',lundi:'2026-12-07',titre:'Semaine de la galette',jours:[1,2,4,5],tranches:T,cells,createdAt:1,updatedAt:Date.now()});
}"""
# 24 prénoms fictifs, 8 par niveau
ELEVES = [('Léa','PS'),('Noah','PS'),('Inès','PS'),('Jules','PS'),('Rose','PS'),('Timéo','PS'),('Lina','PS'),('Adam','PS'),
        ('Sacha','MS'),('Zoé','MS'),('Maëlys','MS'),('Louis','MS'),('Nina','MS'),('Hugo','MS'),('Lya','MS'),('Ayden','MS'),
        ('Emma','GS'),('Noé','GS'),('Lou','GS'),('Yanis','GS'),('Mia','GS'),('Gabin','GS'),('Romy','GS'),('Elio','GS')]
SEED_ELEVES = """async(kids)=>{const db=await new Promise(r=>{const q=indexedDB.open('classe-maternelle');q.onsuccess=()=>r(q.result)});
 const list=kids.map(([p,n],i)=>({id:'k'+i,prenom:p,nom:'',niveau:n,photo:null,sel:true}));
 await new Promise(r=>{const t=db.transaction('meta','readwrite');t.objectStore('meta').put({key:'eleves',list,modifie:Date.now()});t.oncomplete=r});}"""
