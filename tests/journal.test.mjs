import assert from 'node:assert/strict';
import * as J from '../journal.js';
// Petite base en mémoire, avec les mêmes écritures que Firestore.
const S = Symbol(), inc = i => ({ [S]: { i } }), un = (...u) => ({ [S]: { u } }), rm = (...r) => ({ [S]: { r } }), del = () => ({ [S]: { x: 1 } }), sent = v => v && v[S];
const cp = o => JSON.parse(JSON.stringify(o));
let db, H, t;
const put = (o, p, v) => { const k = p.split('.'), z = k.pop(); let x = o; for (const q of k) x = x[q] = x[q] || {}; const s = sent(v); if (!s) x[z] = v; else if (s.i !== undefined) x[z] = (x[z] || 0) + s.i; else if (s.u) x[z] = [...new Set([...(x[z] || []), ...s.u])]; else if (s.r) x[z] = (x[z] || []).filter(y => !s.r.includes(y)); else delete x[z]; };
const reset = () => { db = { F: { epargne: 50000, provisions: { p1: 10000 }, reglages: { budgetsCat: { courses: 60000 } } }, 'operations/o1': { montant: 2000, categorie: 'courses', provision: null }, 'recurrences/r1': { montant: 11700, libelle: 'Taxe' } }; H = []; t = 0; };
// act(['upd', doc, champs] | ['add', doc, v] | ['del', doc])
const act = (...ops) => {
  const c = [], avant = cp(db);
  for (const [k, d, x] of ops) {
    if (k === 'upd') { const r = J.changement(d, x, avant[d], sent); if (r) c.push(r); for (const [p, v] of Object.entries(x)) put(db[d], p, v); }
    if (k === 'add') { c.push({ d, k, v: x }); db[d] = cp(x); }
    if (k === 'del') { c.push({ d, k, v: avant[d] }); delete db[d]; }
  }
  const e = { id: 'e' + (++t), t, c }; H.push(e); return e;
};
const defaire = L => { const c = [], avant = cp(db);
  for (const w of J.inverse(L, d => db[d] || null)) {
    if (w.k === 'del') { c.push({ d: w.d, k: 'del', v: avant[w.d] }); delete db[w.d]; }
    else if (w.k === 'set') { c.push({ d: w.d, k: 'add', v: w.v }); db[w.d] = cp(w.v); }
    else { const x = Object.fromEntries(Object.entries(w.f).map(([p, v]) => [p, v.i !== undefined ? inc(v.i) : v.u ? un(...v.u) : v.r ? rm(...v.r) : v.x ? del() : v.v])); const r = J.changement(w.d, x, avant[w.d], sent); if (r) c.push(r); for (const [p, v] of Object.entries(x)) put(db[w.d], p, v); }
  }
  const e = { id: 'e' + (++t), t, c, u: L.map(x => x.id) };
  for (const x of L) { if (x.u) for (const y of H) if (x.u.includes(y.id)) delete y.x; x.x = e.id; }
  H.push(e); return e; };
const ids = L => L.map(x => x.id);

// Montant d'une charge changé, puis annulé, puis rétabli
reset(); let z = cp(db), a = act(['upd', 'recurrences/r1', { montant: 51000, libelle: 'Taxe' }]);
assert.deepEqual(a.c[0].f, { montant: { b: 11700, a: 51000 } });
let apres = cp(db), u = defaire(J.aDefaire(H, a.id)); assert.deepEqual(db, z); assert.equal(a.x, u.id);
defaire(J.aDefaire(H, u.id)); assert.deepEqual(db, apres); assert.equal(a.x, undefined);
// Suppression : le document revient entier, l'épargne aussi
reset(); z = cp(db); a = act(['del', 'operations/o1'], ['upd', 'F', { epargne: inc(2000) }]); defaire(J.aDefaire(H, a.id)); assert.deepEqual(db, z);
// Deux virements vers la même cagnotte : l'un s'annule sans l'autre
reset(); a = act(['add', 'operations/opAAA', { montant: 5000 }], ['upd', 'F', { 'provisions.p1': inc(5000) }]); act(['add', 'operations/opBBB', { montant: 700 }], ['upd', 'F', { 'provisions.p1': inc(700) }]);
assert.deepEqual(ids(J.aDefaire(H, a.id)), [a.id]); defaire(J.aDefaire(H, a.id)); assert.equal(db.F.provisions.p1, 10700); assert.ok(!db['operations/opAAA'] && db['operations/opBBB']);
// Solde d'épargne redéclaré ensuite : les deux sont liés
reset(); z = cp(db); a = act(['upd', 'F', { epargne: inc(3000) }]); let b = act(['upd', 'F', { epargne: 90000, epargneT: 5 }]);
assert.deepEqual(ids(J.aDefaire(H, a.id)), [b.id, a.id]); defaire(J.aDefaire(H, a.id)); assert.deepEqual(db, z);
// Une provision créée puis utilisée : annuler sa création emporte ce qui s'en sert, pas le reste
reset(); z = cp(db); a = act(['add', 'recurrences/rNEUVE', { montant: 100 }]); b = act(['upd', 'operations/o1', { provision: 'rNEUVE' }], ['upd', 'F', { 'provisions.rNEUVE': inc(-2000) }]); let c = act(['add', 'operations/opNNN', { montant: 1 }]);
assert.deepEqual(ids(J.aDefaire(H, a.id)), [b.id, a.id]); defaire(J.aDefaire(H, a.id)); assert.ok(db['operations/opNNN'] && !db['recurrences/rNEUVE']); assert.equal(db['operations/o1'].provision, null);
// Le cas du 15 décembre : tout annuler depuis la première erreur
reset(); act(['add', 'operations/juste', { montant: 1 }]); z = cp(db);
a = act(['upd', 'operations/o1', { provision: 'precaution', provT: 1 }], ['upd', 'F', { epargne: inc(-2000) }]); act(['del', 'operations/o1'], ['upd', 'F', { epargne: inc(2000) }]); act(['add', 'operations/o1b', { montant: 2000 }]); act(['upd', 'F', { 'reglages.budgetsCat.courses': 50000, jours0: un('2026-12-15') }]);
const D = J.depuis(H, a.id); assert.equal(D.length, 4); defaire(D); delete db.F.jours0; assert.deepEqual(db, z);
assert.equal(J.depuis(H, H[0].id).length, 1);
// Annulation déjà défaite : elle ne bloque plus rien
reset(); a = act(['upd', 'recurrences/r1', { montant: 1 }]); b = act(['upd', 'recurrences/r1', { montant: 2 }]); defaire(J.aDefaire(H, b.id)); assert.deepEqual(ids(J.aDefaire(H, a.id)), [a.id]); defaire(J.aDefaire(H, a.id)); assert.equal(db['recurrences/r1'].montant, 11700);
// Ajout et modification dans la même action, document disparu entre-temps, champs ignorés
reset(); z = cp(db); a = act(['add', 'operations/opQQQ', { montant: 5 }], ['upd', 'operations/opQQQ', { montant: 6 }]); defaire(J.aDefaire(H, a.id)); assert.deepEqual(db, z);
reset(); a = act(['upd', 'operations/o1', { montant: 9 }]); delete db['operations/o1']; assert.deepEqual(J.inverse([a], d => db[d] || null), []);
assert.equal(J.changement('F', { 'pepites.x': 1, 'escalier.m1.ok': 1 }, {}, sent), null);
assert.equal(J.changement('F', { epargne: 5 }, { epargne: 5 }, sent), null);
assert.equal(J.compte([{ d: 'F', k: 'upd', f: { 'verif': { a: 1 } } }]), false); assert.equal(J.compte([{ d: 'F', k: 'upd', f: { epargne: { i: 1 } } }]), true);
assert.equal(J.aOublier(Array.from({ length: 60 }, (_, i) => ({ id: i, t: i, c: [] }))).length, 10);
console.log('journal ok');
