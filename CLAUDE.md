# Ma classe : notes pour Claude

Contexte à lire avant de travailler sur ce dépôt. Tout est en français : l'interface, les messages de commit,
les tests et les échanges (tutoiement).

## Le projet

- Application web d'une seule page, pour **une enseignante de maternelle en triple niveau (PS, MS, GS)**,
  école privée sous contrat, académie d'Aix-Marseille (**zone B**), classe le lundi, mardi, jeudi et vendredi.
- **Usage réservé à la maîtresse** pour organiser et préparer sa classe : rien n'est destiné aux enfants.
- Utilisée sur ordinateur (Chrome, Edge) et **sur iPad** (Safari, ajoutée à l'écran d'accueil).
- Site : <https://eddyber.github.io/MaClasse/> ; page d'aide : <https://eddyber.github.io/MaClasse/aide/>.
- Données synchronisées directement avec le **OneDrive personnel** de l'enseignante (Microsoft Graph,
  application Microsoft Entra inscrite avec ce compte personnel, ID client `b6ffa5cf-bb51-4bc5-a5be-52c18eb373eb`, non secret).
- **Le dépôt est public : jamais de données de classe** (élèves, sauvegardes, documents). Les tests et les
  captures utilisent des prénoms et des fiches inventés.

## Organisation et commandes

| Chemin | Rôle |
| --- | --- |
| `src/app.js` | Tout le code (environ 6 600 lignes, une IIFE) |
| `src/shell.html` | Page, styles, bibliothèques (pdf.js, docx-preview, JSZip) et polices intégrées |
| `build.py` | Produit `dist/` : `index.html` léger, `assets/` (hachés), `Ma-classe.html` autonome, `version.json`, `aide/` |
| `aide/` | Page d'aide (`index.html`) et captures `captures/*.webp` |
| `tests/` | Tests Playwright (`t_*.py`), données fictives (`donnees.py`), `captures_aide.py` |
| `.github/workflows/publier.yml` | Tests Chrome + Safari (WebKit), puis publication GitHub Pages depuis `main` |

```bash
python3 build.py
python3 tests/run_tests.py                 # toute la suite (Chromium)
python3 tests/run_tests.py t_calendrier.py # un test
NAVIGATEUR=webkit python3 tests/run_tests.py
python3 tests/captures_aide.py             # refait les captures de l'aide (après build.py)
```

Variable `CHROME` : chemin d'un Chromium déjà installé (sinon `python -m playwright install chromium`).

## Publication

- Un envoi sur `main` : tests avec les deux moteurs, puis publication **seulement si tout est vert**.
- `run_tests.py` lance 4 tests à la fois (`PARALLELE=1` pour l'un après l'autre ; un port par test, `PORT_TEST`).
  En cours de travail, ne lancer que les tests concernés ; la série complète tourne sur GitHub avant de publier.
- **Un commit déjà vert sur une branche d'essai n'est pas retesté sur `main`** (tâche « Déjà validé ? ») : il faut
  avancer `main` en `--ff-only`, sans nouveau commit. Lancer le workflow à la main refait tous les tests.
- Une autre branche : tests sans publication. Pour une modification risquée, passer par une branche
  `essai/...`, attendre le vert des deux moteurs (`gh run list -R EddyBer/MaClasse`), puis avancer `main`.
- Le dépôt utilise des identifiants d'objets **SHA-256** : le workflow clone avec git au lieu de `actions/checkout`.
- Version affichée = date + identifiant du commit (`VERSION`, `DATE` injectés par `build.py`) ; l'application
  propose « Recharger » quand `version.json` change.

## Repères dans le code

- Routage par hash : `routes.<nom>`, `currentRoute()` ; chaque vue fixe `main.onclick/oninput/onchange` ;
  `route.cleanup` est appelé en quittant une vue (utilisé par le mode journée).
- IndexedDB `classe-maternelle` v9 ; stores : ateliers, journaux, rotations, files, plannings, dossiers,
  documents, sequences, planches, programmations, progressions, plans, materiels, corbeille, meta.
  Fichiers stockés en `ArrayBuffer` (WebKit refuse les Blob en navigation privée).
- Sauvegarde : `saveSoon(store, obj)` (différé), `saveNow`, `flushSaves`, `saveSettings()`.
- Synchronisation : objet `Disk` (dossier local ou OneDrive via `Graph`), index avec eTag, conflits :
  copie « (autre version) » pour cahiers, séquences et fiches ; sauvegarde automatique hebdomadaire (8 gardées).
- Calendrier : `VACANCES_OFFICIELLES` (zones A, B, C, 2026-2027 et 2027-2028), `feries(y)` (Pâques calculé),
  `vacancesOf(an)`, `horsClasse(iso)`, `isClassDay`, `nextClassDay`, `classOrNext`. Réglages par année :
  `an.zone`, `an.vacances` (saisie à la main), `an.joursOff`. **À compléter chaque été** avec le calendrier
  officiel de l'année suivante (arrêté publié au Journal officiel).
- Vues récentes : `routes.journee` (mode journée, créneau en cours), `routes.periode` (vue période et trous),
  `routes.materiel` (matériel de la semaine).
- Corbeille (`corbeilleMettre/Restaurer/Effacer/Purger`, 30 jours) : toute suppression d'un élément entier y passe AVANT
  `DB.del`, sans `dropFile` (le fichier reste, rangé dans « Corbeille »). `refs` garde les liens retirés. Dans l'index
  synchronisé, elle est dans `idx.corbeille` et non `idx.items` (`idxDe`, `idxTous`), pour les appareils pas encore à jour.
- Planification : tout changement passe par `planAvant(p)` puis `planApres(p, snap, …)` (enregistre, met à jour les cahiers,
  « Annuler »). Glisser : `planGlisser` (poignée `.pchip-drag` seulement, pour laisser défiler au doigt) ; `planPlacer`,
  `planCopierDialog`. Cahiers automatiques (`settings.planAuto`, `prefillJournal(…, { auto })`) : seulement les ateliers
  touchés, les cahiers existants, d'aujourd'hui ou à venir ; jamais ce qui est fait à la main (`cell.retires`,
  `cell.encPlan`). C'est un plus : bouton, bandeau et saisie à la main doivent rester (demande explicite).
- Export de la planification : `planFeuilles` mesure la grille et le matériel dans `#print-root` et choisit la plus grande
  échelle (paysage `--p`, portrait `--q`) qui tient sur une page sans couper de mot, jamais sous l'échelle 1 (8,3 pt).
  Tailles dans `planCSS(f)` : `calc(n*var(--v))` à l'impression, points pour Word (Word ne lit ni `var` ni `calc`).
- Plan de classe : une place = `{ id: élève, k: identifiant de la place, x, y, parent }`, plusieurs par élève (demande
  explicite) ; `plCle(s)` (anciennes places sans `k`), `plPlaces`, `plLieu`, `plDebout` (encore sans table), `plRemplirCoin`.
- Nouvelle année (`routes.annee`, fonctions `ps…`) : change SEULEMENT élèves, plan de classe et calendrier (demande explicite).
  Préparation dans `settings.passage`, appliquée à la rentrée par `psVerifier()` (après un échange réussi si OneDrive :
  `Sync.ok`) ; anciennes listes dans `settings.classes` ; plan archivé = `p.classe` (ses élèves : `plEleves(p)`) ; retour en
  arrière par l'entrée `passage` de la corbeille (`psAnnuler`). Identifiants dérivés de la préparation, identiques partout.
- Sélection de plusieurs ateliers : `S.ui.lot`, `lotClic`, `lotDialogue`. Cahier pour remplaçant : `routes.remplacant`,
  `rpHTML(jours)`, textes dans `settings.remplacant`.
- L'application ne s'ouvre PAS hors ligne (pas de service worker) : proposé le 1er janvier 2027, pas encore retenu.
- Espace OneDrive (`OdEspace`, `odEspaceLire()`) : `/me/drive` (quota) et taille du dossier, dans les réglages, relu au
  plus toutes les 5 minutes. Le détail par appareil a été proposé et refusé.
- Sous-domaines : `a.sousDomaines` / `q.sousDomaines` (textes, plusieurs, ceux du domaine unique de la fiche ou de la
  séquence). Listes dans `settings.sousDomaines[domaine]` seulement si modifiées, sinon programme officiel (`sousDe(dom)`).
  Filtre commun `sousFiltre()` : au moins un des choisis. Renommer dans les réglages renomme dans les fiches.
- Emploi du temps (`routes.edt`) : la journée type commune est le journal `estModele` sans `jourSemaine`
  (`modele()`) ; une journée propre à un jour est un journal `estModele` avec `jourSemaine` (1 à 6, id
  `modele-<n>`, `dayModel(wd)`). `modeleFor(date)` choisit le bon modèle pour créer un cahier. Domaines et
  sous-domaines d'un créneau : pour tous, et en plus par niveau. Toujours passer par `edtLireDoms(c)`, `edtPropre(D, k)`,
  `edtEcrireDoms(c, D)` et `edtBascule(c, commun)`. Rangement : activité commune `c.domaines`, `c.sousDomaines`,
  `c.plus[niveau]` ; une activité par niveau `c.tous`, `cells[niveau].domaines/sousDomaines` (ancienne forme : `domaine`).
  `sousDomaines` = `{ cléDomaine: [textes] }`. Sans choix, domaines devinés (`edtAuto`). Couleur de la case : `c.couleur`, choisie à la main, jamais déduite des domaines (les domaines
  n'ont pas de code couleur dans cet onglet : demande explicite). `cells[k].modalites`, `cells[k].note` (commentaire). Fusion entre jours : `c.fus = [[1, 2], …]`
  sur le créneau, affichée seulement si horaires et contenus (`edtSig`) sont identiques. `edtLayout()` place les
  blocs (grille CSS dont les lignes grandissent avec le texte) ; `edtPrint()` imprime la grille sur une page, sans
  les volumes (`edtVolumes()`, écran seulement) : tailles en `--u` (part de la largeur de la feuille), deux échelles calculées
  (`--p` paysage, `--q` portrait), car l'iPad peut ignorer `@page` et imprimer en portrait. Ne pas remettre de largeur en px.
- Impression : `printHTML()` remplit `#print-root` puis le vide après impression.

## Pièges connus

- WebKit : pas de Blob dans IndexedDB ni dans le corps des requêtes simulées (utiliser des `ArrayBuffer`),
  pas d'OPFS en contexte éphémère (le test de sauvegarde automatique est sauté sur WebKit).
- Les tests lisent `#print-root` avant `page.pdf()` (il est vidé après impression).
- Dans les tests, `pg.goto(URL + '#vue')` ne recharge pas la page si seule l'ancre change : passer par
  `about:blank` pour forcer un rechargement.
- `.gitignore` : attention aux motifs trop larges (un ancien `*sauvegarde*` masquait un test).

## Préférences exprimées au fil du projet

- **Vérifier dans le code ce qui existe déjà avant de proposer une amélioration.**
- L'existant doit continuer de fonctionner : ajouter des tests pour chaque fonction, lancer toute la suite.
- Travailler jusqu'à ce que ce soit testé et déployé ; tenir la page d'aide à jour (texte et captures)
  quand une fonction change.
- Choix de présentation retenus : couleurs pastel par niveau (PS `#F5BCAE`, MS `#B7DFC6`, GS `#BBCFF4`),
  thème crème et mode nuit, cahiers journaux en style « Pastilles » (récréations et méridienne hachurées),
  planification en modèle A (grille + page matériel), progressions et programmation colorées par domaine.

## Idées évoquées, pas encore faites (vérifier avant de proposer)

Ouverture sans Internet, recherche globale, modalités et commentaires de l'emploi du temps dans les cahiers, suivi et observations des élèves, PAP, sorties scolaires, APC,
PPMS, chiffrement des données, et éventuellement un espace séparé pour le primaire (CP à CM2).
