// Choix des notifications : une par jour au plus, jamais la nuit, rien de périmé, rappel doux.
import assert from 'node:assert/strict';
import { choisir, paris } from '../notify/choix.mjs';
const at = s => Date.parse(s); // heures UTC ; Paris = UTC+1 en hiver
const plan = { prefs: { on: true }, plans: { f1: [
  { id: 'ech-1', at: at('2026-12-07T17:00:00Z'), kind: 'echeances', title: 'Dans 3 jours : Charges Eleven', body: '…' },
  { id: 'pt-1', at: at('2027-01-01T08:30:00Z'), kind: 'point', title: 'Le point de décembre est prêt', body: '…' }] }, lastNote: '2026-12-07' };

assert.equal(paris(at('2026-12-07T17:00:00Z')).h, 18);
assert.equal(choisir(plan, at('2026-12-07T16:00:00Z')), null, 'pas avant l\'heure');
assert.equal(choisir(plan, at('2026-12-07T17:07:00Z')).id, 'ech-1');
assert.equal(choisir({ ...plan, envoyes: { 'ech-1': 1 } }, at('2026-12-07T17:07:00Z')), null, 'jamais deux fois');
assert.equal(choisir(plan, at('2026-12-08T07:07:00Z')), null, 'périmé après 6 h');
assert.equal(choisir({ ...plan, dernier: at('2026-12-07T08:00:00Z') }, at('2026-12-07T17:07:00Z')), null, 'une par jour');
assert.equal(choisir({ ...plan, prefs: { on: true, echeances: false } }, at('2026-12-07T17:07:00Z')), null, 'sorte coupée');
assert.equal(choisir({ ...plan, prefs: { on: false } }, at('2026-12-07T17:07:00Z')), null, 'coupé');
assert.equal(choisir(plan, at('2027-01-01T08:37:00Z')).id, 'pt-1');
assert.equal(choisir(plan, at('2026-12-07T22:07:00Z')), null, 'jamais la nuit');
// Rappel de saisie : le soir, après 3 jours sans rien noter, une fois par semaine.
const r = choisir({ prefs: { on: true }, lastNote: '2026-12-03' }, at('2026-12-06T18:07:00Z'));
assert.equal(r && r.kind, 'rappel');
assert.equal(choisir({ prefs: { on: true }, lastNote: '2026-12-04' }, at('2026-12-06T18:07:00Z')), null, '2 jours : pas encore');
assert.equal(choisir({ prefs: { on: true }, lastNote: '2026-12-03' }, at('2026-12-06T12:07:00Z')), null, 'le soir seulement');
assert.equal(choisir({ prefs: { on: true, rappel: false }, lastNote: '2026-12-01' }, at('2026-12-06T18:07:00Z')), null);
assert.equal(choisir({ prefs: { on: true }, lastNote: '2026-12-01', dernierRappel: at('2026-12-03T18:00:00Z') }, at('2026-12-06T18:07:00Z')), null, 'une fois par semaine');
console.log('ok, notifications');
