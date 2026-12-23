# Consignes pour ce dépôt

- Appli web sans framework ni étape de build : modifier les fichiers directement, puis `node tests/budget.test.mjs`, `node tests/notifs.test.mjs`, `node tests/journal.test.mjs` et `node --check app.js`.
- Textes de l'appli : vouvoiement, conventions françaises (montants 12,50 €, guillemets « »), jamais de tiret cadratin. `typo()` ajoute les espaces insécables avant : ; ! ? au rendu.
- Charte : projet Claude « Pépite », `charte-marque-pepite.md`. Mascotte et gestes : mêmes noms que l'appli enfants (MatBeca/tresor-famille).
- Jamais de conseil en investissement personnalisé : l'appli personnalise le budget, jamais un produit ; aucun établissement, fonds ni lien d'affiliation.
- `firestore.rules` est partagé avec l'appli enfants : toute modification doit garder les règles des deux applis.
- À chaque mise en ligne : `VERSION` (app.js) et `CACHE` (sw.js) changent ensemble.
- Écritures : passer par `updateDoc`, `addDoc`… d'app.js, qui notent l'action pour « Mes dernières actions » (journal.js). Les versions en `…0` servent aux écritures automatiques, jamais annulables.
