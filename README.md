# Ma classe

Application de préparation de classe pour une maternelle en triple niveau (PS, MS, GS) :
ateliers, cahiers journaux, planification, rotations, séquences, programmation annuelle,
progressions, documentation, étiquettes et plan de classe.

Site : <https://eddyber.github.io/MaClasse/>

## Où sont les données ?

**Jamais dans ce dépôt**, qui est public. Les données de la classe restent dans le navigateur
et dans le dossier OneDrive choisi dans « Réglages et sauvegarde ». Ce dépôt ne contient que le programme.
N'y déposez ni sauvegarde, ni liste d'élèves, ni document de classe.

## Organisation

| Chemin | Contenu |
| --- | --- |
| `src/app.js` | Tout le code de l'application |
| `src/shell.html` | La page : styles, polices et bibliothèques intégrées (pdf.js, docx-preview, JSZip) |
| `build.py` | Assemble `src/` dans `dist/` : `index.html` (page publiée, légère), `assets/` (polices et bibliothèques, gardées en cache par le navigateur), `Ma-classe.html` (version autonome en un seul fichier) et `version.json` |
| `tests/` | Tests automatiques (navigateur Chromium piloté par Playwright) et données fictives |
| `aide/` | Page d’aide publiée sur le site (`aide/index.html`) et ses captures d’écran |
| `.github/workflows/publier.yml` | Assemblage, tests et publication automatiques |

## Publication

Chaque modification envoyée sur la branche `main` déclenche, sur GitHub :

1. l'assemblage de `dist/index.html`, avec un numéro de version (date + identifiant de la modification) ;
2. les tests, deux fois : avec le moteur de Chrome et Edge, et avec celui de Safari (iPad) ;
3. la publication du site, **seulement si tous les tests sont réussis avec les deux moteurs**.

Une branche autre que `main` lance les tests sans publier : pratique pour essayer une modification.
Si `main` avance ensuite exactement jusqu'à ce commit, il est publié sans refaire les tests.

Le suivi se trouve dans l'onglet **Actions** du dépôt. Les PDF produits par les tests y sont téléchargeables
(« exports-pdf ») pour vérifier la mise en page.

Quand une nouvelle version est publiée, l'application ouverte affiche « Une nouvelle version de Ma classe
est disponible » avec un bouton **Recharger**. Le numéro de version est affiché en bas du menu.

## Travailler en local

```bash
python build.py                     # produit dist/index.html (version de développement)
pip install playwright && python -m playwright install chromium
python tests/run_tests.py           # tous les tests
python tests/run_tests.py t_plan.py # un seul test
NAVIGATEUR=webkit python tests/run_tests.py   # avec le moteur de Safari (python -m playwright install webkit)
python tests/captures_aide.py       # refait les captures de la page d’aide (classe d’exemple)
```

Pour un usage sans Internet sur l'ordinateur, la version autonome `Ma-classe.html` (un seul fichier)
se télécharge depuis « Réglages et sauvegarde ». Elle fonctionne avec un dossier de l'ordinateur
au lieu de la connexion directe à OneDrive.

## Synchronisation avec OneDrive

- L'application ne relit l'index de OneDrive que si son étiquette de version a changé : une relève
  sans changement ne télécharge rien.
- Les envois vers OneDrive se font par quatre en parallèle.
- Une sauvegarde automatique (.zip des données, sans les fiches jointes déjà rangées dans le dossier) est
  faite chaque semaine dans « Sauvegardes / Automatiques » ; les 8 dernières sont gardées. Désactivable
  dans « Réglages et sauvegarde ».
- Un document modifié sur deux appareils en même temps n'est jamais écrasé en silence : la version la
  plus récente garde sa place, l'autre est conservée à côté, marquée « (autre version) », et un message
  le signale. Pour les programmations, progressions et planifications, la plus récente est gardée et un
  message le signale.
