// Historique des actions : ce qu'une action a changé, comment la défaire, et ce qui en dépend. Sans Firebase, testé à part.
// Une action = { id, t (ms), p (auteur), l (libellé), c: [changements], u?: [actions qu'elle annule], x?: action qui l'a annulée }.
// Un changement = { d: 'F' | 'operations/ID' | 'recurrences/ID', k: 'add' | 'del' | 'upd', v?: document, f?: { chemin: { b, a } | { i } | { u } | { r } } }.
//   b / a : valeur avant / après (absente si le champ n'existait pas) ; i : montant ajouté ; u / r : éléments ajoutés à / retirés d'une liste.
export const MAX = 50, MAX_TAILLE = 40000, MAX_TOTAL = 150000;
// Jamais enregistrés : badges, marches, membres du foyer, historique lui-même.
const HORS = /^(pepites|escalier|profil|membres|noms|invit|journal|statsOff|importCats)(\.|$)/;
// Enregistrés avec le reste, mais une action qui ne change qu'eux n'apparaît pas, et ils ne relient pas deux actions.
const MINEURS = /^(verif|jours0|joursVus|epargneT)(\.|$)/;
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const lire = (o, p) => p.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);

// data : champs envoyés à updateDoc ; sent(v) décrit un incrément, une suppression… ; avant : le document avant l'écriture.
export function changement(d, data, avant, sent) {
  const f = {};
  for (const [p, v] of Object.entries(data)) {
    if (d === 'F' && HORS.test(p)) continue;
    const s = sent(v), b = lire(avant, p);
    if (s && s.i !== undefined) { if (s.i) f[p] = { i: s.i }; continue; }
    if (s && s.u) { const n = s.u.filter(x => !(b || []).some(y => eq(x, y))); if (n.length) f[p] = { u: n }; continue; }
    if (s && s.r) { const n = s.r.filter(x => (b || []).some(y => eq(x, y))); if (n.length) f[p] = { r: n }; continue; }
    const a = s && s.x ? undefined : v;
    if (!eq(a, b)) f[p] = { ...(b === undefined ? {} : { b }), ...(a === undefined ? {} : { a }) };
  }
  return Object.keys(f).length ? { d, k: 'upd', f } : null;
}
export const compte = c => c.some(x => x.k !== 'upd' || Object.keys(x.f).some(p => x.d !== 'F' || !MINEURS.test(p)));

const croise = (x, y) => {
  if (x.d !== y.d) return false;
  if (x.k !== 'upd' || y.k !== 'upd') return true;
  return Object.entries(x.f).some(([p, a]) => !(x.d === 'F' && MINEURS.test(p)) && Object.entries(y.f).some(([q, b]) => {
    if (p !== q && !p.startsWith(q + '.') && !q.startsWith(p + '.')) return false;
    return !(p === q && ((a.i !== undefined && b.i !== undefined) || ((a.u || a.r) && (b.u || b.r))));
  }));
};
// Deux actions sont liées si elles touchent la même chose, ou si l'une se sert de ce que l'autre a créé ou supprimé.
export function liees(a, b) {
  if (a.c.some(x => b.c.some(y => croise(x, y)))) return true;
  const ids = a.c.filter(x => x.k !== 'upd').map(x => x.d.split('/')[1]), txt = ids.length ? JSON.stringify(b.c) : '';
  return ids.some(i => txt.includes(i));
}
const actives = J => J.filter(e => !e.x && !e.u);
// Ce qu'il faut défaire pour annuler l'action : elle, et les plus récentes qui en dépendent. De la plus récente à la plus ancienne.
export function aDefaire(J, id) {
  const e = J.find(x => x.id === id); if (!e) return [];
  const R = [e];
  for (const x of actives(J).filter(x => x.t > e.t && x.id !== id).sort((a, b) => a.t - b.t)) if (R.some(r => liees(r, x))) R.push(x);
  return R.sort((a, b) => b.t - a.t);
}
export const depuis = (J, id) => { const e = J.find(x => x.id === id); return e ? actives(J).filter(x => x.t >= e.t).sort((a, b) => b.t - a.t) : []; };

// Écritures qui défont une liste d'actions. etat(d) : le document tel qu'il est maintenant (null s'il n'existe plus).
export function inverse(L, etat) {
  const W = [], la = {}, vit = d => la[d] ?? !!etat(d);
  for (const e of L) for (const c of [...e.c].reverse()) {
    if (c.k === 'add') { if (vit(c.d)) W.push({ d: c.d, k: 'del' }); la[c.d] = false; continue; }
    if (c.k === 'del') { W.push({ d: c.d, k: 'set', v: c.v }); la[c.d] = true; continue; }
    if (!vit(c.d)) continue;
    const f = {};
    for (const [p, x] of Object.entries(c.f)) {
      if (x.i !== undefined) f[p] = { i: -x.i };
      else if (x.u) f[p] = { r: x.u };
      else if (x.r) f[p] = { u: x.r };
      else if (c.d === 'F' && MINEURS.test(p) && p !== 'epargneT' && !eq(lire(etat('F'), p), x.a)) continue;
      else f[p] = 'b' in x ? { v: x.b } : { x: 1 };
    }
    if (Object.keys(f).length) W.push({ d: c.d, k: 'upd', f });
  }
  return W;
}
// Actions à oublier pour rester léger : les plus anciennes d'abord.
export function aOublier(J) {
  let n = 0, s = 0;
  return [...J].sort((a, b) => b.t - a.t).filter(e => { n++; s += JSON.stringify(e).length; return n > MAX || s > MAX_TOTAL; }).map(e => e.id);
}
