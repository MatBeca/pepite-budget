// Calculs de C'est Pépite Budget. Fonctions pures, testées dans tests/budget.test.mjs.
// Montants en centimes (entiers). Dates locales au format 'AAAA-MM-JJ'.

export const ENV = {
  essentiel: { label: 'Essentiel', color: '#2F6FEB' },
  plaisir: { label: 'Plaisir', color: '#E0438F' },
  avenir: { label: 'Avenir', color: '#13A05A' }
};

export const CATS = {
  courses: { label: 'Courses', ic: '🛒', env: 'essentiel' },
  midi: { label: 'Repas du midi (travail)', ic: '🥪', env: 'essentiel' },
  logement: { label: 'Logement', ic: '🏠', env: 'essentiel' },
  energie: { label: 'Énergie', ic: '💡', env: 'essentiel' },
  transport: { label: 'Transport', ic: '🚗', env: 'essentiel' },
  sante: { label: 'Santé', ic: '🩺', env: 'essentiel' },
  enfants: { label: 'Enfants', ic: '🧸', env: 'essentiel' },
  telecom: { label: 'Téléphone et internet', ic: '📱', env: 'essentiel' },
  assurances: { label: 'Assurances', ic: '🛡️', env: 'essentiel' },
  impots: { label: 'Impôts', ic: '🏛️', env: 'essentiel' },
  sorties: { label: 'Restaurants et sorties', ic: '🍽️', env: 'plaisir' },
  loisirs: { label: 'Loisirs', ic: '🎨', env: 'plaisir' },
  shopping: { label: 'Shopping', ic: '🛍️', env: 'plaisir' },
  cadeaux: { label: 'Cadeaux', ic: '🎁', env: 'plaisir' },
  abonnements: { label: 'Abonnements', ic: '📺', env: 'plaisir' },
  admin: { label: 'Frais administratifs et juridiques', ic: '📄', env: 'essentiel' },
  divers: { label: 'Divers', ic: '📦', env: 'plaisir' },
  remboursement: { label: 'Remboursement de dette', ic: '📉', env: 'essentiel' },
  livret: { label: 'Livrets d\'épargne', ic: '🏦', env: 'avenir' },
  assurancevie: { label: 'Assurance-vie', ic: '☂️', env: 'avenir' },
  bourse: { label: 'Bourse (PEA, compte-titres)', ic: '📈', env: 'avenir' },
  per: { label: 'Épargne retraite (PER)', ic: '🧓', env: 'avenir' },
  immolocatif: { label: 'Crédit immobilier locatif', ic: '🏢', env: 'essentiel' },
  immoenligne: { label: 'Immobilier en ligne (SCPI, financement participatif)', ic: '🧱', env: 'avenir' },
  crypto: { label: 'Crypto-actifs', ic: '🪙', env: 'avenir' },
  epenfants: { label: 'Épargne des enfants', ic: '🐷', env: 'avenir' },
  placement: { label: 'Autre placement', ic: '💼', env: 'avenir' },
  provision: { label: 'Provision (vacances, Noël, voiture…)', ic: '🏖️', env: 'plaisir' }
};
export const CATS_IN = {
  salaire: { label: 'Salaire', ic: '💼' },
  allocations: { label: 'Allocations', ic: '👪' },
  prime: { label: 'Prime', ic: '⭐' },
  rembourse: { label: 'Remboursement reçu', ic: '↩️' },
  loyers: { label: 'Loyers perçus', ic: '🔑' },
  autre: { label: 'Autre revenu', ic: '➕' }
};
export const CAT_EPARGNE = { label: 'Épargne', ic: '🌱', env: 'avenir' };
export const CAT_AJUST = { label: 'Ajustement du solde', ic: '⚖️', env: null };

export const envOf = (op, map = {}) => {
  if (op.sens === 'epargne') return 'avenir';
  if (op.sens !== 'sortie' || op.categorie === 'ajustement') return null;
  if (op.env) return op.env;
  return map[op.categorie] || (CATS[op.categorie] || CATS.divers).env;
};

/* ---------- dates ---------- */
const pad = n => String(n).padStart(2, '0');
export const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
export const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 86400000); // b - a
const dim = (y, m) => new Date(y, m + 1, 0).getDate(); // jours dans le mois m (0-11)
const onDay = (y, m, day) => key(new Date(y, m, Math.min(day, dim(y, m))));

// Début du cycle en cours et prochaine paie. cycle = 'paie' (de paie à paie) ou 'mois' (mois civil).
export function cycleOf(today, jourPaie, cycle = 'paie') {
  const t = parse(today), y = t.getFullYear(), m = t.getMonth();
  if (cycle === 'mois') return { start: onDay(y, m, 1), next: onDay(y, m + 1, 1) };
  const thisMonth = onDay(y, m, jourPaie);
  if (today >= thisMonth) return { start: thisMonth, next: onDay(y, m + 1, jourPaie) };
  return { start: onDay(y, m - 1, jourPaie), next: thisMonth };
}

// Échéances d'une opération récurrente entre from (inclus) et to (exclu).
export function occurrences(r, from, to) {
  const out = [];
  if (!r || r.actif === false) return out;
  const f = r.frequence || 'mensuelle';
  if (f === 'hebdomadaire') {
    let d = from;
    while (parse(d).getDay() !== (r.jour % 7)) d = addDays(d, 1);
    for (; d < to; d = addDays(d, 7)) out.push(d);
    return out;
  }
  const step = { mensuelle: 1, trimestrielle: 3, annuelle: 12 }[f] || 1;
  const a = parse(from);
  for (let i = -1; i < 14; i++) {
    const y = a.getFullYear(), m = a.getMonth() + i;
    const mm = ((m % 12) + 12) % 12;
    if (step > 1 && ((mm - ((r.mois || 1) - 1)) % step + step) % step !== 0) continue;
    const d = onDay(y, m, r.jour || 1);
    if (d >= from && d < to) out.push(d);
  }
  return [...new Set(out)].sort();
}

// Équivalent mensuel d'une récurrence, en centimes.
export const mensuel = r => {
  if (!r || r.actif === false) return 0;
  const k = { mensuelle: 1, hebdomadaire: 52 / 12, trimestrielle: 1 / 3, annuelle: 1 / 12 }[r.frequence || 'mensuelle'] || 1;
  return Math.round(r.montant * k);
};

export const revenusMensuels = recs => recs.filter(r => r.sens === 'entree').reduce((s, r) => s + mensuel(r), 0);
export const chargesMensuelles = recs => recs.filter(r => r.sens === 'sortie').reduce((s, r) => s + mensuel(r), 0);

/* ---------- solde et chiffre du jour ---------- */
// Solde estimé du compte courant : solde de départ + tout ce qui a été saisi depuis.
export function solde(F, ops) {
  const ts = F.ancrage?.ts || 0;
  let s = F.ancrage?.solde || 0;
  for (const o of ops) {
    if ((o.creeLe || 0) <= ts) continue;
    if (o.dejaDansSolde) continue; // virement fait avant le solde de départ : déjà dedans
    s += o.sens === 'entree' ? o.montant : -o.montant;
  }
  return s;
}

// Une échéance est faite si une opération confirmée porte son identifiant.
export const occKey = (rid, d) => `${rid}@${d}`;
export const doneSet = ops => new Set(ops.filter(o => o.recurrenceId && o.occ).map(o => occKey(o.recurrenceId, o.occ)));

// Échéances non confirmées du cycle (y compris en retard), avec leur date.
// depuis : date du solde de départ. Les échéances antérieures sont déjà dans ce solde, donc ignorées.
export function pending(recs, ops, start, next, depuis = '') {
  const done = doneSet(ops), out = [];
  for (const r of recs) for (const d of occurrences(r, start, next)) if (d >= depuis && !done.has(occKey(r.id, d))) out.push({ r, d });
  return out.sort((a, b) => a.d < b.d ? -1 : 1);
}

// Chiffre du jour (en centimes, arrondi à l'euro inférieur) et son détail.
export const prevStart = (today, F) => { const c = cycleOf(today, F.reglages.jourPaie, F.reglages.cycle); return cycleOf(addDays(c.start, -1), F.reglages.jourPaie, F.reglages.cycle).start; };
export const depuisOf = F => F.ancrage?.ts ? key(new Date(F.ancrage.ts)) : '';
export function chiffreDuJour({ F, ops, recs, today, rituel }) {
  const { start, next } = cycleOf(today, F.reglages.jourPaie, F.reglages.cycle);
  const s = solde(F, ops), depuis = depuisOf(F);
  // Les échéances non confirmées du cycle précédent comptent aussi : oubliées, elles sont sans doute déjà passées en banque.
  const aVenir = pending(recs.filter(r => r.sens === 'sortie'), ops, prevStart(today, F), next, depuis).reduce((t, p) => t + p.r.montant, 0);
  // Cycle commencé avant le solde de départ : l'épargne de ce cycle est déjà faite ou n'était pas prévue.
  const epargneAFaire = rituel?.epargne || start < depuis ? 0 : (F.reglages.virement || 0);
  // Rentrées régulières attendues avant la paie principale (second salaire, loyers perçus, allocations…) : elles financent aussi le cycle.
  const entrees = pending(recs.filter(r => r.sens === 'entree' && !r.estPaie), ops, prevStart(today, F), next, depuis).reduce((t, p) => t + p.r.montant, 0);
  const jours = Math.max(1, diffDays(today, next));
  const dispo = s + entrees - aVenir - epargneAFaire;
  const parJour = Math.floor(dispo / jours / 100) * 100;
  return { solde: s, entrees, aVenir, epargneAFaire, jours, dispo, parJour, start, next };
}

/* ---------- enveloppes ---------- */
export function budgets(F, recs) {
  const rev = revenusMensuels(recs), rep = F.reglages.repartition || { essentiel: 50, plaisir: 30, avenir: 20 };
  return { essentiel: Math.round(rev * rep.essentiel / 100), plaisir: Math.round(rev * rep.plaisir / 100), avenir: Math.round(rev * rep.avenir / 100) };
}
export function depenses(ops, start, next, map) {
  const t = { essentiel: 0, plaisir: 0, avenir: 0 };
  for (const o of ops) {
    if (o.date < start || o.date >= next) continue;
    const e = envOf(o, map);
    if (e) t[e] += o.montant;
  }
  return t;
}

// Besoin mensuel de référence pour le mois d'avance et le coussin : le plus grand des deux,
// charges fixes ou enveloppe Essentiel.
export const besoinMensuel = (F, recs) => Math.max(chargesMensuelles(recs), budgets(F, recs).essentiel);

/* ---------- saisie : catégories probables ---------- */
export function suggest(ops, now = new Date(), n = 3) {
  const h = now.getHours(), we = [0, 6].includes(now.getDay());
  const score = {};
  for (const o of ops) {
    if (o.sens !== 'sortie' || !CATS[o.categorie] || o.recurrenceId) continue;
    const d = new Date(o.creeLe || 0), oh = d.getHours(), owe = [0, 6].includes(d.getDay());
    const w = 1 + (Math.abs(oh - h) <= 2 ? 2 : 0) + (owe === we ? 1 : 0);
    score[o.categorie] = (score[o.categorie] || 0) + w;
  }
  const order = Object.keys(score).sort((a, b) => score[b] - score[a]);
  for (const c of ['courses', 'sorties', 'transport', 'shopping']) if (!order.includes(c)) order.push(c);
  return order.slice(0, n);
}

// Plus longue série de jours consécutifs avec au moins une saisie manuelle,
// ou déclarés « sans dépense » (zero : liste de dates).
const joursNotes = (ops, zero = []) => new Set([...ops.filter(o => !o.recurrenceId && o.categorie !== 'ajustement' && o.sens !== 'epargne').map(o => o.date), ...zero]);
export function serieMax(ops, zero = []) {
  const days = [...joursNotes(ops, zero)].sort();
  let best = 0, cur = 0, prev = null;
  for (const d of days) { cur = prev && diffDays(prev, d) === 1 ? cur + 1 : 1; best = Math.max(best, cur); prev = d; }
  return best;
}
export function serieActuelle(ops, today, zero = []) {
  const set = joursNotes(ops, zero);
  let d = set.has(today) ? today : addDays(today, -1), n = 0;
  while (set.has(d)) { n++; d = addDays(d, -1); }
  return n;
}

/* ---------- montants saisis au pavé ---------- */
export function toCents(buf) {
  if (!buf) return 0;
  const [e, c = ''] = buf.split(',');
  return (parseInt(e || '0', 10) * 100) + parseInt((c + '00').slice(0, 2), 10);
}
export function padPress(buf, k) {
  if (k === 'del') return buf.slice(0, -1);
  if (k === ',') return buf.includes(',') ? buf : (buf || '0') + ',';
  if (buf.includes(',') && buf.split(',')[1].length >= 2) return buf;
  if (!buf.includes(',') && buf.replace(/^0+/, '').length >= 6) return buf;
  if (buf === '0') return k;
  return buf + k;
}

/* ---------- suivi au mois civil ---------- */
// Le chiffre du jour court de paie à paie ; les bilans, moyennes et budgets se suivent du 1er au dernier jour du mois.
export const debutMois = k => k.slice(0, 8) + '01';
export const moisSuivant = k => { const d = parse(k); return key(new Date(d.getFullYear(), d.getMonth() + 1, 1)); };
export const moisPrecedent = k => { const d = parse(k); return key(new Date(d.getFullYear(), d.getMonth() - 1, 1)); };
// Une paie reçue à partir du 20, et le virement d'épargne de son rituel, financent le mois suivant : ils y sont rattachés.
export const JOUR_BASCULE = 20;
export function dateSuivi(o, paieIds = []) {
  const paie = (o.sens === 'entree' && (o.categorie === 'salaire' || paieIds.includes(o.recurrenceId))) || o.via === 'rituel';
  return paie && parse(o.date).getDate() >= JOUR_BASCULE ? moisSuivant(o.date) : o.date;
}
export const opsSuivi = (ops, paieIds = []) => ops.map(o => { const d = dateSuivi(o, paieIds); return d === o.date ? o : { ...o, date: d }; });

// Fin de mois : pour chaque catégorie du quotidien, dépensé (saisies à la main) face au budget prévu.
// mois : mois complets, du plus récent au plus ancien. La proposition est la moyenne des 3 derniers, arrondie à 10 €.
export function ajustements(ops, budgetsCat = {}, mois = [], cats = []) {
  if (!mois.length) return [];
  const last = mois[0], ref = mois.slice(0, 3);
  const sum = (m, k) => ops.reduce((s, o) => s + (o.sens === 'sortie' && !o.recurrenceId && o.categorie === k && o.date >= m.start && o.date < m.next ? o.montant : 0), 0);
  const out = [];
  for (const k of cats) {
    const bud = budgetsCat[k] || 0, dep = sum(last, k);
    if (!dep) continue; // rien noté : on ne baisse pas un budget sur une absence de saisie
    if (!bud && dep < 3000) continue;
    if (bud && Math.abs(dep - bud) < Math.max(2000, bud * 0.1)) continue;
    const moy = Math.round(ref.reduce((s, m) => s + sum(m, k), 0) / ref.length);
    const prop = Math.max(1000, Math.round(moy / 1000) * 1000);
    if (prop === bud) continue;
    out.push({ k, bud, dep, moy, prop, n: ref.length });
  }
  return out.sort((a, b) => Math.abs(b.dep - b.bud) - Math.abs(a.dep - a.bud));
}

/* ---------- bilan santé ---------- */
// asc : plus c'est haut, mieux c'est. Sinon, plus c'est bas, mieux c'est.
export const niveau = (v, vert, rouge, asc = true) => v == null ? null : asc ? (v >= vert ? 'vert' : v < rouge ? 'rouge' : 'orange') : (v <= vert ? 'vert' : v > rouge ? 'rouge' : 'orange');
export function sante(x) {
  const pct = a => (a == null || !(x.rev > 0)) ? null : Math.round(a / x.rev * 1000) / 10;
  const mois = x.besoin > 0 ? Math.floor(x.coussin / x.besoin * 10) / 10 : null;
  const endet = pct(x.credits), ess = pct(x.essentiel), ep = pct(x.epargne);
  return [
    { id: 'coussin', v: mois, niv: niveau(mois, x.moisCoussin || 3, 1) },
    { id: 'endettement', v: endet, niv: niveau(endet, 30, 35, false) },
    { id: 'essentiel', v: ess, niv: niveau(ess, 50, 60, false) },
    { id: 'epargne', v: ep, niv: niveau(ep, 20, 10) },
    { id: 'decouvert', v: x.decouvert, niv: x.decouvert == null ? null : x.decouvert === 0 ? 'vert' : x.decouvert === 1 ? 'orange' : 'rouge' }
  ];
}

/* ---------- diagnostic et objectif d'épargne ---------- */
// Part des revenus consacrée à l'avenir (virement + ce qui part déjà : crédits d'investissement, épargne des enfants…).
export const PROFILS = [
  { id: 'petit', l: 'Petit épargnant', pct: 10 },
  { id: 'moyen', l: 'Épargnant moyen', pct: 20 },
  { id: 'gros', l: 'Gros épargnant', pct: 30 }
];
// x : montants mensuels en centimes. rev, prelEss, prelPlaisir (prélevés), engage (Avenir déjà prélevé), quotEss, quotPlaisir (dépenses du quotidien).
export function diagnostic(x) {
  const rev = x.rev || 0, ess = (x.prelEss || 0) + (x.quotEss || 0), pl = (x.prelPlaisir || 0) + (x.quotPlaisir || 0), engage = x.engage || 0;
  const reste = rev - ess - pl - engage;
  const pc = v => rev > 0 ? Math.round(v / rev * 100) : 0;
  const profils = PROFILS.map(p => {
    const vir = Math.max(0, Math.floor((rev * p.pct / 100 - engage) / 1000) * 1000);
    const manque = Math.max(0, vir - reste);
    const etat = manque === 0 ? 'ok' : manque <= pl ? 'effort' : 'hors';
    return { ...p, vir, manque, etat, marge: Math.max(0, reste - vir), an: vir * 12 };
  });
  const reco = [...profils].reverse().find(p => p.etat === 'ok') || profils.find(p => p.etat === 'effort') || null;
  return { rev, ess, pl, engage, reste, quot: (x.quotEss || 0) + (x.quotPlaisir || 0), pct: { essentiel: pc(ess), plaisir: pc(pl), avenir: pc(engage), reste: pc(reste) }, profils, reco: reco ? reco.id : null };
}
// Enveloppes qui découlent d'un objectif : Avenir = l'objectif, Essentiel = au moins 50 % ou le besoin réel, Plaisir = le reste.
export function repartitionPour(d, pct) {
  const ess = Math.min(100 - pct, Math.max(50, Math.ceil(d.pct.essentiel / 5) * 5));
  return { essentiel: ess, plaisir: 100 - pct - ess, avenir: pct };
}

/* ---------- chiffre du jour, calculé à partir du plan ---------- */
// Une opération « notée » : saisie à la main (ni prélèvement, ni épargne du mois, ni ajustement).
export const estNotee = o => !o.recurrenceId && !o.provision && o.via !== 'auto' && o.via !== 'mois' && o.via !== 'rituel' && o.categorie !== 'ajustement';
// Quotidien du mois = revenus − prélèvements − épargne prévue, + rentrées exceptionnelles − ce qui a été noté.
// Le mois de l'inscription est compté au prorata des jours restants.
export function chiffreDuMois({ rev, prel, epargne, ops, today, depuis = '', catsRevenus = [] }) {
  const start = debutMois(today), next = moisSuivant(today), jm = diffDays(start, next);
  let depenses = 0, epExtra = 0, entrees = 0;
  for (const o of ops) {
    // Mois entamé à l'inscription : seules comptent les dépenses à partir de l'inscription, comme le quotidien.
    if (o.date < start || o.date >= next || o.date < depuis || !estNotee(o)) continue;
    if (o.sens === 'sortie') depenses += o.montant;
    else if (o.sens === 'epargne') epExtra += o.montant;
    else if (o.sens === 'entree' && !catsRevenus.includes(o.categorie)) entrees += o.montant;
  }
  const plein = rev - prel - epargne;
  const part = depuis > start ? Math.max(0, diffDays(depuis, next)) / jm : 1;
  const budget = Math.round(plein * part);
  const reste = budget + entrees - depenses - epExtra;
  const jours = diffDays(today, next);
  return { start, next, rev, prel, epargne, plein, part, budget, entrees, depenses, epExtra, reste, jours, parJour: Math.floor(reste / jours / 100) * 100, rythme: Math.floor(plein / jm / 100) * 100 };
}

/* ---------- épargne et placements ---------- */
// Familles de placement : des repères généraux, jamais une recommandation. precaution : compte dans le coussin.
export const FAMILLES = {
  livret: { perte: false, dispo: 'disponible à tout moment', risque: 'sans risque de perte', precaution: true, ex: 'Livret A, LDDS, LEP, livrets bancaires' },
  assurancevie: { perte: false, dispo: 'retrait possible en quelques jours', risque: 'risque selon les supports choisis', ex: 'fonds en euros, unités de compte' },
  bourse: { perte: true, dispo: 'revente en quelques jours', risque: 'risque de perte en capital', ex: 'actions, fonds, ETF' },
  per: { perte: false, dispo: 'bloqué jusqu\'à la retraite, sauf cas prévus par la loi', risque: 'risque selon les supports choisis', ex: 'plan d\'épargne retraite' },
  immoenligne: { perte: true, dispo: 'revente parfois difficile', risque: 'risque de perte en capital', ex: 'parts de SCPI, plateformes de financement participatif' },
  crypto: { perte: true, dispo: 'revente rapide', risque: 'risque de perte élevé, valeur très variable', ex: 'bitcoin, autres crypto-actifs' },
  epenfants: { perte: false, dispo: 'appartient à vos enfants', risque: 'selon le support', ex: 'livrets et comptes au nom des enfants' },
  provision: { perte: false, provision: true, dispo: 'mis de côté pour une dépense prévue', risque: 'sans risque de perte', ex: 'vacances, cadeaux de Noël, entretien de la voiture, rentrée scolaire' },
  placement: { perte: false, dispo: 'selon le placement', risque: 'selon le placement', ex: 'tout autre placement' }
};
export const EPARGNE_CATS = Object.keys(FAMILLES);
export const estEpargne = r => r.sens === 'sortie' && EPARGNE_CATS.includes(r.categorie);

/* ---------- diagnostic détaillé : repères courants, indicateur par indicateur ---------- */
// Montants mensuels en centimes. Renvoie les indicateurs dans l'ordre de priorité, avec leur niveau et les chiffres utiles.
export const PRIORITE = ['plan', 'decouvert', 'endettement', 'coussin', 'ordre', 'epargne', 'logement', 'essentiels', 'plaisir', 'crypto', 'diversif'];
export function avis(x) {
  const rev = x.rev || 0, pc = a => rev > 0 ? Math.round(a / rev * 1000) / 10 : null, r10 = c => Math.ceil(c / 1000) * 1000;
  const out = [];
  out.push({ id: 'plan', niv: x.libre < 0 ? 'rouge' : 'vert', libre: x.libre, manque: Math.max(0, -x.libre) });
  if (x.decouvert != null) out.push({ id: 'decouvert', v: x.decouvert, niv: x.decouvert === 0 ? 'vert' : x.decouvert === 1 ? 'orange' : 'rouge' });
  const endet = x.credits == null ? null : pc(x.credits);
  out.push({ id: 'endettement', v: endet, niv: niveau(endet, 30, 35, false), exces: endet == null ? 0 : Math.max(0, r10(x.credits - rev * 0.35)) });
  const mois = x.besoin > 0 ? Math.floor(x.coussin / x.besoin * 10) / 10 : null, cible = (x.moisCoussin || 3) * (x.besoin || 0);
  const manqueC = Math.max(0, cible - (x.coussin || 0));
  out.push({ id: 'coussin', v: mois, niv: niveau(mois, x.moisCoussin || 3, 1), manque: manqueC, delai: x.prec > 0 && manqueC > 0 ? Math.ceil(manqueC / x.prec) : null });
  const coussinOk = mois != null && mois >= (x.moisCoussin || 3);
  out.push({ id: 'ordre', niv: !coussinOk && x.placRisque > 0 ? 'orange' : 'vert', coussinOk, placRisque: x.placRisque, redir: Math.min(x.placRisque || 0, r10(Math.max(5000, manqueC / 6))) });
  const ep = pc(x.epTot);
  out.push({ id: 'epargne', v: ep, niv: niveau(ep, 20, 10), manque: Math.max(0, r10(rev * 0.2 - x.epTot)) });
  if (x.logement > 0) { const lg = pc(x.logement); out.push({ id: 'logement', v: lg, niv: niveau(lg, 33, 40, false) }); }
  const ess = pc(x.essentiels);
  out.push({ id: 'essentiels', v: ess, niv: niveau(ess, 50, 60, false), exces: Math.max(0, r10(x.essentiels - rev * 0.5)) });
  const pl = pc(x.plaisir);
  out.push({ id: 'plaisir', v: pl, niv: pl == null ? null : pl <= 30 ? 'vert' : 'orange', exces: Math.max(0, r10(x.plaisir - rev * 0.3)) });
  if (x.crypto > 0 && x.epTot > 0) { const c = Math.round(x.crypto / x.epTot * 1000) / 10; out.push({ id: 'crypto', v: c, niv: niveau(c, 10, 20, false), exces: Math.max(0, r10(x.crypto - x.epTot * 0.1)) }); }
  if (x.plac >= 20000 && x.famMax) { const d = Math.round(x.famMax.v / x.plac * 100); out.push({ id: 'diversif', v: d, fam: x.famMax.k, niv: d > 70 ? 'orange' : 'vert' }); }
  return out;
}
// Les trois priorités : d'abord le rouge, puis l'orange, dans l'ordre de PRIORITE.
export const priorites = (a, n = 3) => a.filter(i => i.niv === 'rouge' || i.niv === 'orange').sort((p, q) => (p.niv === q.niv ? 0 : p.niv === 'rouge' ? -1 : 1) || PRIORITE.indexOf(p.id) - PRIORITE.indexOf(q.id)).slice(0, n);

/* ---------- défis : faire baisser un poste du quotidien, palier par palier ---------- */
export const DEFI_CATS = ['courses', 'midi', 'sorties', 'shopping', 'loisirs', 'transport', 'cadeaux', 'divers'];
// Un palier d'environ 7 % ; 15 % pour les repas du midi, où une gamelle remplace facilement un repas acheté.
export const PALIER = { midi: 0.15 };
export const cibleDefi = (cat, base) => Math.max(0, Math.floor(base * (1 - (PALIER[cat] ?? 0.07)) / 1000) * 1000);
export const depCat = (ops, cat, m) => ops.reduce((s, o) => s + (o.sens === 'sortie' && estNotee(o) && o.categorie === cat && o.date >= m.start && o.date < m.next ? o.montant : 0), 0);
// Propositions classées par gain : la moyenne réelle des 3 derniers mois complets, ou le budget à défaut.
export function proposeDefis(ops, budgetsCat = {}, mois = []) {
  const ref = mois.slice(0, 3), out = [];
  for (const cat of DEFI_CATS) {
    const mesure = ref.some(m => depCat(ops, cat, m) > 0);
    const base = mesure ? Math.round(ref.reduce((s, m) => s + depCat(ops, cat, m), 0) / ref.length) : (budgetsCat[cat] || 0);
    if (base < 5000) continue;
    const cible = cibleDefi(cat, base);
    out.push({ cat, base, cible, gain: base - cible, mesure });
  }
  return out.sort((a, b) => b.gain - a.gain);
}
// Un défi compte toute une catégorie, ou seulement les dépenses marquées pour lui (« Habits des filles »).
export const depDefi = (ops, D, m) => D.type === 'tag' ? ops.reduce((s, o) => s + (o.sens === 'sortie' && estNotee(o) && o.defi === D.id && o.date >= m.start && o.date < m.next ? o.montant : 0), 0) : depCat(ops, D.cat, m);
export const MAX_DEFIS = 3;
