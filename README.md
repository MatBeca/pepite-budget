# C'est Pépite Budget

L'appli des parents de la famille C'est Pépite : le budget au quotidien, puis l'épargne, sans connecter sa banque.

- En ligne : https://matbeca.github.io/pepite-budget/
- Même projet Firebase que l'appli enfants (`tresor-famille`), même compte de connexion.
- Cahier des charges de la V1 : projet Claude « Pépite », `claude/budget-v1-cahier-des-charges.md`.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `app.css`, `app.js` | l'appli (rendu par `render()`, actions par `data-act`) |
| `budget.js` | calculs purs : cycles, échéances, chiffre du jour, enveloppes, séries |
| `mascot.js`, `pepites.js` | la mascotte et les dessins des pépites (copies de l'appli enfants) |
| `legal.js` | politique de confidentialité |
| `firestore.rules` | règles **communes aux deux applis**, à coller en entier dans la console Firebase |
| `tests/budget.test.mjs` | tests des calculs : `node tests/budget.test.mjs` |

## Données (Firestore)

`foyers/{uid}` : réglages, ancrage du solde, épargne déclarée, escalier, rituels du jour de paie.
Sous-collections `operations`, `recurrences`, `usage`. Montants en centimes entiers.

## Publier une nouvelle version

Changer ensemble `VERSION` dans `app.js` et `CACHE` dans `sw.js`, et incrémenter `?v=` dans `index.html` si un fichier statique change.
