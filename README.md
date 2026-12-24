# C'est Pépite Épargne

L'appli des parents de la famille C'est Pépite : le budget au quotidien, puis l'épargne, sans connecter sa banque.

- En ligne : https://matbeca.github.io/pepite-budget/
- Même projet Firebase que l'appli enfants (`tresor-famille`), même compte de connexion.
- Cahier des charges de la V1 : projet Claude « Pépite », `claude/budget-v1-cahier-des-charges.md`.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `app.css`, `app.js` | l'appli (rendu par `render()`, actions par `data-act`) |
| `budget.js` | calculs purs : mois, échéances, montant du jour, diagnostic, séries, lecture des captures bancaires |
| `mascot.js`, `pepites.js` | la mascotte et les dessins des pépites (copies de l'appli enfants) |
| `legal.js` | politique de confidentialité |
| `firestore.rules` | règles **communes aux deux applis**, à coller en entier dans la console Firebase |
| `tests/budget.test.mjs` | tests des calculs : `node tests/budget.test.mjs` |
| `journal.js` | historique des actions et retour arrière, testé par `tests/journal.test.mjs` |

## Données (Firestore)

`foyers/{uid}` : réglages, ancrage du solde, épargne déclarée, escalier, rituels du jour de paie.
Sous-collections `operations`, `recurrences`, `usage`. Montants en centimes entiers.

## Publier une nouvelle version

Changer ensemble `VERSION` dans `app.js` et `CACHE` dans `sw.js`, et incrémenter `?v=` dans `index.html` si un fichier statique change.

## Import d'une capture bancaire

Le lecteur de texte (tesseract.js, `vendor/ocr/`) tourne dans le navigateur : la capture ne quitte pas le téléphone. `budget.js` reconstitue les lignes (`lignesMots`), lit dates, libellés et montants (`lireReleve`) et propose une catégorie (`devineCat`). L'appli écarte ce qui est déjà dans le plan ou déjà noté, puis affiche un écran de vérification. Sur Android, l'appli installée apparaît dans le menu « Partager » (`share_target` du manifeste, reçu par `sw.js`).

## Inviter à Pépite Cagnotte

`invitation()` (budget.js, testée) décide si une carte s'affiche en bas de l'accueil : seulement s'il y a des enfants dans le budget et si l'appli enfants ne sert pas déjà. Une à la fois, 7 jours au plus, 45 jours de silence ensuite, 6 en tout, et « Ne plus me le proposer » est définitif. Textes : `INVITS` (app.js). État : `cagProp` dans le foyer. Pour ajouter un moment : une ligne dans `MOMENTS`, un texte dans `INVITS`.
