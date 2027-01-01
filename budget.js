// Calculs de C'est Pépite Épargne. Fonctions pures, testées dans tests/budget.test.mjs.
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
  beaute: { label: 'Hygiène et beauté', ic: '💇', env: 'plaisir' },
  cadeaux: { label: 'Cadeaux', ic: '🎁', env: 'plaisir' },
  abonnements: { label: 'Abonnements', ic: '📺', env: 'plaisir' },
  admin: { label: 'Frais administratifs et juridiques', ic: '📄', env: 'essentiel' },
  imprevu: { label: 'Imprévu (dépense exceptionnelle)', ic: '⚡', env: 'essentiel' },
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
  cadeau: { label: 'Cadeau ou don', ic: '🎁' },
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
    for (; d < to; d = addDays(d, 7)) if (!r.debut || d >= r.debut) out.push(d);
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
  // Une ligne qui commence plus tard (r.debut, premier jour d'un mois) n'a pas d'échéance avant.
  return [...new Set(out)].filter(d => !r.debut || d >= r.debut).sort();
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
/* ---------- saisons ---------- */
// Repères de départ par poste et par mois (1 = mois ordinaire) : des estimations prudentes, remplacées par
// l'historique de la personne dès qu'un même mois a été noté l'année précédente.
export const SAISONS = {
  cadeaux: { 11: 1.3, 12: 4 },
  shopping: { 1: 1.2, 7: 1.15, 9: 1.2, 11: 1.2, 12: 1.4 },
  sorties: { 7: 1.3, 8: 1.3, 12: 1.25 },
  loisirs: { 2: 1.15, 4: 1.1, 7: 1.4, 8: 1.4 },
  transport: { 7: 1.25, 8: 1.25 },
  courses: { 12: 1.1 },
  enfants: { 9: 1.5 }
};
export const NOM_SAISON = { 1: 'les soldes', 2: 'les vacances d\'hiver', 4: 'les vacances de printemps', 7: 'l\'été', 8: 'l\'été', 9: 'la rentrée', 11: 'les fêtes qui approchent', 12: 'les fêtes' };
export const PROV_SAISON = { 1: 'Soldes', 7: 'Vacances d\'été', 8: 'Vacances d\'été', 9: 'Rentrée', 11: 'Noël', 12: 'Noël' };
export const moisNum = start => +start.slice(5, 7);
export const coefRepere = (k, start) => (SAISONS[k] || {})[moisNum(start)] || 1;
// Coefficient d'un poste pour un mois : la propre histoire de la personne si le même mois existe l'an passé
// (dépense de ce mois-là rapportée à la moyenne des 12 mois), sinon le repère de départ.
export function coefSaison(ops, k, start, histo = []) {
  const an = histo.find(m => m.start === `${+start.slice(0, 4) - 1}${start.slice(4)}`);
  if (an && histo.length >= 12) {
    const sum = m => ops.reduce((s, o) => s + (!o.recurrenceId && catDep(o) === k && o.date >= m.start && o.date < m.next ? valDep(o) : 0), 0);
    const moy = histo.slice(0, 12).reduce((s, m) => s + sum(m), 0) / 12;
    if (moy > 0) return Math.min(5, Math.max(0.5, sum(an) / moy));
  }
  return coefRepere(k, start);
}

// Budgets à revoir au point du mois. Les dépenses sont ramenées à un mois ordinaire (divisées par le coefficient
// de saison) avant d'en faire la moyenne : décembre ne gonfle pas le budget cadeaux de toute l'année. Un dépassement
// expliqué par la saison est signalé comme tel (saison: true), sans proposer de relever le budget.
// exc(k, début du mois) : ce poste a été déclaré exceptionnel ce mois-là, le mois ne compte pas dans sa moyenne.
export function ajustements(ops, budgetsCat = {}, mois = [], cats = [], coef = () => 1, exc = () => false) {
  if (!mois.length) return [];
  const last = mois[0], ref = mois.slice(0, 3);
  const sum = (m, k) => ops.reduce((s, o) => s + (!o.recurrenceId && catDep(o) === k && o.date >= m.start && o.date < m.next ? valDep(o) : 0), 0);
  const out = [];
  for (const k of cats) {
    const bud = budgetsCat[k] || 0, dep = sum(last, k), cl = coef(k, last.start);
    if (!dep) continue; // rien noté : on ne baisse pas un budget sur une absence de saisie
    if (!bud && dep < 3000) continue;
    if (bud && Math.abs(dep - bud) < Math.max(2000, bud * 0.1)) continue;
    const refK = ref.filter(m => m === last || !exc(k, m.start)), moy = Math.round(refK.reduce((s, m) => s + sum(m, k) / coef(k, m.start), 0) / refK.length);
    if (cl >= 1.15 && dep > bud && dep / cl <= Math.max(bud * 1.1, bud + 2000)) { out.push({ k, bud, dep, moy, prop: bud, n: ref.length, saison: true, surplus: dep - bud, ms: moisNum(last.start) }); continue; }
    const prop = Math.max(1000, Math.round(moy / 1000) * 1000);
    if (prop === bud) continue;
    out.push({ k, bud, dep, moy, prop, n: refK.length });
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
// Un remboursement rattaché à un poste (sécu et mutuelle pour la santé, article rendu…) vient en déduction de ce poste.
export const estRemb = o => o.sens === 'entree' && !!o.pour && !!CATS[o.pour];
export const catDep = o => estRemb(o) ? o.pour : o.categorie;
// Avance à se faire rembourser (resto pour un ami, frais pour l'employeur) : hors quotidien tant qu'elle est attendue ;
// si elle ne sera pas remboursée, ce qui manque revient sur le quotidien du mois de la dépense.
export const avOuverte = o => o.sens === 'sortie' && !!o.avance && !o.perdu && (o.rendu || 0) < o.montant;
export const valDep = o => o.sens === 'sortie' ? (o.avance ? (o.perdu ? o.montant - (o.rendu || 0) : 0) : o.montant) : estRemb(o) ? -o.montant : 0;
export const estNotee = o => !o.recurrenceId && !o.provision && o.via !== 'auto' && o.via !== 'mois' && o.via !== 'rituel' && o.categorie !== 'ajustement' && !(o.avance && !o.perdu);
// Quotidien du mois = revenus − prélèvements − épargne prévue, + rentrées exceptionnelles − ce qui a été noté.
// Le mois de l'inscription est compté au prorata des jours restants.
export function chiffreDuMois({ rev, prel, epargne, ops, today, depuis = '', catsRevenus = [] }) {
  const start = debutMois(today), next = moisSuivant(today), jm = diffDays(start, next);
  let depenses = 0, epExtra = 0, entrees = 0;
  for (const o of ops) {
    // Mois entamé à l'inscription : seules comptent les dépenses à partir de l'inscription, comme le quotidien.
    if (o.date < start || o.date >= next || o.date < depuis || !estNotee(o)) continue;
    if (o.sens === 'sortie' || estRemb(o)) depenses += valDep(o);
    else if (o.sens === 'epargne') epExtra += o.montant;
    else if (o.sens === 'entree' && !catsRevenus.includes(o.categorie)) entrees += o.montant - (o.avM || 0); // la part qui solde une avance n'est pas un revenu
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
  // Plan qui ne tient qu'à cause de l'épargne prévue : un objectif ambitieux (orange), pas un plan cassé (rouge).
  out.push({ id: 'plan', niv: x.libre >= 0 ? 'vert' : x.libre + (x.mis || 0) >= 0 ? 'orange' : 'rouge', libre: x.libre, manque: Math.max(0, -x.libre) });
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

/* ---------- postes du quotidien qu'on peut baisser dans « Y arriver » ---------- */
export const POSTES_BAISSE = ['courses', 'midi', 'sorties', 'shopping', 'beaute', 'loisirs', 'transport', 'cadeaux', 'divers'];
export const depCat = (ops, cat, m) => ops.reduce((s, o) => s + (estNotee(o) && catDep(o) === cat && o.date >= m.start && o.date < m.next ? valDep(o) : 0), 0);

/* ---------- versements automatiques dans une provision ---------- */
// Ce qui est vraiment versé un mois donné : les échéances passées, sauf si le mois a été coché à la main (le montant coché est déjà dans la cagnotte).
export const coche = (r, ops, m) => ops.find(o => o.recurrenceId === r.id && o.montant > 0 && (o.occ || o.date) >= m.start && (o.occ || o.date) < m.next) || null;
export function verseAuto(r, ops, m, today) {
  if (ops.some(o => o.recurrenceId === r.id && (o.occ || o.date) >= m.start && (o.occ || o.date) < m.next)) return 0;
  return occurrences(r, m.start, m.next).filter(d => d <= today).length * r.montant;
}

/* ---------- cadeaux de l'année : anniversaires et Noël dans une seule provision ---------- */
// P : les personnes [{ id, l, j, mo, a (cadeau), f (fête), n (Noël) }], montants en centimes. Une date sans année suffit.
export function evtCadeaux(P, from, to) {
  const L = [], a0 = parse(from).getFullYear(), noel = P.reduce((s, p) => s + (p.n || 0), 0);
  for (let y = a0; y <= parse(to).getFullYear(); y++) {
    for (const p of P) { const m = (p.a || 0) + (p.f || 0); if (!p.mo || !p.j || !m) continue; const fin = new Date(y, p.mo, 0).getDate(), d = key(new Date(y, p.mo - 1, Math.min(p.j, fin))); L.push({ k: `${p.id}|${y}`, d, l: p.l, m, a: p.a || 0, f: p.f || 0 }); }
    if (noel) L.push({ k: `noel|${y}`, d: `${y}-12-25`, noel: true, l: 'Noël', m: noel });
  }
  return L.filter(e => e.d >= from && e.d < to).sort((a, b) => a.d.localeCompare(b.d));
}
// Combien mettre de côté : l'année divisée par 12, toujours le même montant pour qu'un virement automatique n'ait jamais à changer.
// La cagnotte paie ce qu'elle peut ; les premiers mois, manque dit ce qui ira sur le quotidien. depart : mois du premier versement.
export function planCadeaux(P, { today, depart, jour = 5, c0 = 0, paye = {} }) {
  const an = P.reduce((s, p) => s + (p.mo && p.j ? (p.a || 0) + (p.f || 0) : 0) + (p.n || 0), 0), n = Math.ceil(an / 1200) * 100, a = parse(today);
  const vers = []; for (let k = depart, i = 0; i < 13; i++, k = moisSuivant(k)) { const d = parse(k); vers.push(addDays(k, Math.min(jour, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()) - 1)); }
  let c = c0, i = 0;
  const evts = evtCadeaux(P, today, key(new Date(a.getFullYear() + 1, a.getMonth(), a.getDate()))).map(e => {
    while (i < vers.length && vers[i] <= e.d) { c += n; i++; }
    const m = Math.max(0, e.m - (paye[e.k] || 0)), manque = Math.max(0, m - c); c = Math.max(0, c - m);
    return { ...e, m, manque };
  });
  return { an, n, evts };
}

/* ---------- analyse de l'historique : ce que j'ai fait, et pourquoi ça change ---------- */
// Les dépenses notées d'une période, un poste ou tous. v : montant net des remboursements ; n : nombre de dépenses.
export const notees = (ops, m, k = '') => ops.filter(o => o.date >= m.start && o.date < m.next && (o.sens === 'sortie' || estRemb(o)) && estNotee(o) && valDep(o) && (!k || catDep(o) === k));
export function parPoste(ops, m) {
  const t = {};
  for (const o of notees(ops, m)) { const k = catDep(o), x = t[k] = t[k] || { k, v: 0, n: 0 }; x.v += valDep(o); if (o.sens === 'sortie') x.n++; }
  return Object.values(t).sort((a, b) => b.v - a.v);
}
// La période à comparer : le mois d'avant, arrêté au même jour si le mois est en cours. Rien si ce mois-là n'a pas été suivi en entier.
export function periodeAvant(m, today, depuis = '') {
  const start = moisPrecedent(m.start), fin = m.start;
  if (start < depuis) return null;
  if (today >= m.next) return { start, next: fin, entier: true };
  const c = addDays(start, diffDays(m.start, today) + 1);
  return { start, next: c < fin ? c : fin, entier: false };
}
// Pourquoi un poste a bougé : plus souvent (n), plus cher à chaque fois (prix), ou une grosse dépense à elle seule. En euros entiers, la somme tombe juste.
export function pourquoi(ops, k, m, av) {
  const P = p => { const L = notees(ops, p, k), S = L.filter(o => o.sens === 'sortie'); return { v: L.reduce((s, o) => s + valDep(o), 0), b: S.reduce((s, o) => s + valDep(o), 0), n: S.length, S }; };
  const e = v => Math.round(v / 100) * 100, a = P(av), b = P(m), ecart = e(b.v) - e(a.v), r = { avant: a.v, apres: b.v, na: a.n, nb: b.n, ecart, sens: 'pareil' };
  if (Math.abs(ecart) >= Math.max(500, a.v * 0.05)) r.sens = ecart > 0 ? 'plus' : 'moins';
  if (!a.n || !b.n || a.v !== a.b || b.v !== b.b) return r; // rien à comparer, ou un remboursement fausse le prix moyen
  r.ma = a.v / a.n; r.mb = b.v / b.n; r.parNombre = e((b.n - a.n) * r.ma); r.parPrix = ecart - r.parNombre;
  if (r.sens === 'pareil') return r;
  const g = [...b.S].sort((x, y) => valDep(y) - valDep(x))[0];
  if (ecart > 0 && b.n > 1 && valDep(g) >= ecart * 0.6 && valDep(g) >= 2 * (b.v - valDep(g)) / (b.n - 1)) { r.cause = 'grosse'; r.op = g; }
  else r.cause = Math.abs(r.parNombre) >= Math.abs(r.parPrix) ? 'nombre' : 'prix';
  return r;
}
// Les faits marquants d'un mois. Les imprévus et les postes déclarés exceptionnels sont mis à part : ils ne disent rien des habitudes.
export function faitsDuMois(ops, m, { today, depuis = '', exc = () => false } = {}) {
  const L = notees(ops, m), S = L.filter(o => o.sens === 'sortie'), P = parPoste(ops, m), total = P.reduce((s, x) => s + x.v, 0), av = periodeAvant(m, today, depuis), hors = k => k === 'imprevu' || exc(k, m.start) || (!!av && exc(k, av.start));
  const r = { total, n: S.length, premier: P[0] && P[0].v > 0 && total > 0 ? { ...P[0], part: Math.round(P[0].v / total * 100) } : null, av, hausses: [], baisses: [], hors: P.filter(x => hors(x.k) && x.v > 0) };
  r.grosse = S.length > 1 ? [...S].sort((a, b) => valDep(b) - valDep(a))[0] : null;
  if (av) {
    const Q = parPoste(ops, av), clefs = [...new Set([...P, ...Q].map(x => x.k))].filter(k => !hors(k)), val = (T, k) => (T.find(x => x.k === k) || { v: 0 }).v;
    r.avN = notees(ops, av).length;
    r.ecart = clefs.reduce((s, k) => s + val(P, k) - val(Q, k), 0);
    const D = clefs.map(k => ({ k, d: val(P, k) - val(Q, k) })).filter(x => Math.abs(x.d) >= 1000);
    r.hausses = D.filter(x => x.d > 0).sort((a, b) => b.d - a.d).slice(0, 2); r.baisses = D.filter(x => x.d < 0).sort((a, b) => a.d - b.d).slice(0, 2);
  }
  const fin = today < m.next ? addDays(today, 1) : m.next, deb = depuis > m.start ? depuis : m.start, nbj = Math.max(0, diffDays(deb, fin)), pris = new Set(S.map(o => o.date));
  r.sansDepense = 0; for (let i = 0; i < nbj; i++) if (!pris.has(addDays(deb, i))) r.sansDepense++;
  // Un jour de la semaine qui pèse vraiment : au moins trois semaines de recul, dix dépenses, deux dates différentes, et 30 % du total.
  const H = S.filter(o => !hors(o.categorie)), th = H.reduce((s, o) => s + valDep(o), 0);
  if (nbj >= 21 && H.length >= 10) {
    const J = [0, 1, 2, 3, 4, 5, 6].map(j => { const x = H.filter(o => parse(o.date).getDay() === j); return { j, v: x.reduce((s, o) => s + valDep(o), 0), d: new Set(x.map(o => o.date)).size }; }).sort((a, b) => b.v - a.v)[0];
    if (J.d >= 2 && J.v >= th * 0.3) r.jour = { j: J.j, part: Math.round(J.v / th * 100) };
  }
  return r;
}

/* ---------- import d'une capture bancaire (texte lu sur le téléphone) ---------- */
const sansAcc = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const MOIS_TXT = ['janv', 'fev', 'mars', 'avr', 'mai', 'juin', 'juil', 'aout', 'sept', 'oct', 'nov', 'dec'];
const RX_MT = /([+\-−–—]?)\s*((?:\d{1,3}(?:[   .]\d{3})+)|\d+)[,.](\d{2})\s*(?:€|eur(?:os?)?)?\s*$/i;
const RX_MT2 = /([+\-−–—]?)\s*(\d{3,6})\s*(?:€|eur(?:os?)?)\s*$/i; // montant lu sans sa virgule : « 1618 € »
const RX_JJMM = /\b(\d{1,2})[/.](\d{1,2})(?:[/.](\d{2,4}))?\b/g;
const RX_JMOIS = /\b(\d{1,2})(?:er)?\s+(janv|fevr?|mars|avr|mai|juin|juil|aout|sept?|oct|nov|dec)[a-z]*\.?(?:\s+(\d{4}))?/g;
const ENTETE = /^(?:(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|aujourd'?hui|hier|le)\s*)*$/;
function dateTxt(j, mo, y, today) {
  if (!(j >= 1 && j <= 31 && mo >= 1 && mo <= 12)) return null;
  const ty = +today.slice(0, 4), tm = +today.slice(5, 7);
  if (y == null) y = mo > tm ? ty - 1 : ty; else if (y < 100) y += 2000;
  return onDay(y, mo - 1, j);
}
// Toutes les dates d'un texte, dans l'ordre.
export function datesDans(s, today) {
  const t = sansAcc(s.toLowerCase()), out = [];
  if (/\baujourd'?hui\b/.test(t)) out.push([t.indexOf('aujourd'), today]);
  if (/\bhier\b/.test(t)) out.push([t.indexOf('hier'), addDays(today, -1)]);
  for (const m of t.matchAll(RX_JJMM)) { const d = dateTxt(+m[1], +m[2], m[3] ? +m[3] : null, today); if (d) out.push([m.index, d]); }
  for (const m of t.matchAll(RX_JMOIS)) { const d = dateTxt(+m[1], MOIS_TXT.findIndex(x => m[2].startsWith(x)) + 1, m[3] ? +m[3] : null, today); if (d) out.push([m.index, d]); }
  return out.sort((a, b) => a[0] - b[0]).map(x => x[1]);
}
const PREFIXES = /^(?:paiement\s+(?:par\s+)?carte|carte\s+bancaire|carte|cb|achat\s+cb|achat|prlv\s+sepa|prlv|prelevement\s+sepa|prelevement|prélèvement\s+sepa|prélèvement|vir(?:ement)?\s+(?:sepa\s+)?(?:inst(?:antane)?\s+)?(?:recu|reçu|emis|émis|de|vers|depuis)?|vir(?:ement)?(?:\s+sepa)?|facture\s+carte|du)\b[\s:*.-]*/i;
// Libellé lisible : sans dates, préfixes bancaires ni numéros de carte.
export function nettoieLibelle(s) {
  let t = s.replace(RX_JJMM, ' ').replace(/\b\d{1,2}(?:er)?\s+(?:janv|févr?|fevr?|mars|avr|mai|juin|juil|août|aout|sept?|oct|nov|déc|dec)[a-zéû]*\.?(?:\s+\d{4})?/gi, ' ')
    .replace(/\b(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b/gi, ' ').replace(/\b(?:cb|carte)\s*\*+\s*\d{2,}\b|\bx\d{4}\b|\*\d{4}\b/gi, ' ').replace(/\s+/g, ' ').trim();
  const retrait = /^retrait/i.test(t);
  for (let i = 0; i < 3; i++) t = t.replace(PREFIXES, '').trim();
  t = t.replace(/^retrait\s+(?:dab|gab|distributeur)?\s*/i, '').trim();
  t = t.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).slice(0, 60);
  return retrait ? `Retrait${t ? ' ' + t : ''}` : (t || 'Opération');
}
// Lit le texte d'une capture de relevé : une ligne par opération, avec date, libellé, montant et sens.
export function lireReleve(texte, today) {
  const L = String(texte || '').split(/\n/).map(s => s.replace(/[|»«_~©®›‹>]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/(?:\s+[^\d\s€]{1,2})+$/, '')).filter(Boolean);
  let cur = null, attente = [];
  const out = [];
  // Libellé sur deux lignes : la seconde ligne complète l'opération du dessus (sauf mentions d'état).
  const suite = A => { const o = out[out.length - 1]; if (!o) return; const x = A.filter(t => /\p{L}{3}/u.test(t) && t.length < 40 && !/autoris|en cours|a venir|à venir|pointee|pointée|carte n|differe|différé/i.test(t)); if (x.length) { o.brut = `${o.brut} ${x.join(' ')}`.slice(0, 100); o.libelle = nettoieLibelle(o.brut); } };
  for (const l of L) {
    const a = l.match(RX_MT) || (m2 => m2 && Object.assign([m2[0], m2[1], m2[2].slice(0, -2), m2[2].slice(-2)], { index: m2.index }))(l.match(RX_MT2)), reste = a ? l.slice(0, a.index).trim() : l;
    const ds = datesDans(reste, today);
    if (!a) {
      if (ds.length && ENTETE.test(sansAcc(nettoieLibelle(reste).toLowerCase()).replace(/operation/, '').trim())) { cur = ds[ds.length - 1]; suite(attente); attente = []; }
      else attente.push(l);
      continue;
    }
    if (/\bsolde\b|\ba venir\b|\btotal\b(?!\s*energ)|\bdisponible\b|\bencours\b/i.test(sansAcc(l))) { attente = []; continue; }
    let lib = reste;
    if (!/\p{L}{2}/u.test(lib.replace(RX_JJMM, ''))) lib = attente.length ? attente.pop() + ' ' + lib : lib;
    suite(attente); attente = [];
    const d = ds.length ? ds[ds.length - 1] : datesDans(lib, today).pop() || cur;
    const montant = Number(a[2].replace(/\D/g, '')) * 100 + Number(a[3]);
    if (!montant) continue;
    out.push({ date: d, libelle: nettoieLibelle(lib), brut: lib.slice(0, 80), signe: /[-−–—]/.test(a[1]) ? '-' : a[1] === '+' ? '+' : '', montant, sansDate: !d });
  }
  const datees = out.some(o => !o.sansDate);
  // En tête de capture, avant toute date : le solde du compte, pas une opération.
  const L2 = datees ? out.filter((o, i) => !o.sansDate || out.slice(0, i).some(x => !x.sansDate)) : out;
  const moins = L2.some(o => o.signe === '-'), plus = L2.some(o => o.signe === '+');
  return L2.map(({ signe, ...o }) => ({ ...o, date: o.date || today, sens: signe === '-' ? 'sortie' : signe === '+' ? 'entree' : moins && !plus ? 'entree' : 'sortie' }));
}
// Catégorie probable d'après le libellé. « appris » : les corrections déjà faites par le foyer.
const MOTS = [
  ['abonnements', /netflix|spotify|disney|canal\+?|deezer|amazon prime|prime video|youtube|apple\.com|icloud|google (?:one|storage)|dazn|molotov/],
  ['sorties', /uber ?eats|deliveroo|just ?eat|restau|resto\b|brasserie|bistro|cafe\b|bar\b|mc ?do|mcdonald|burger|kfc|sushi|pizz|starbucks|cinema|pathe|ugc|gaumont|creperie|traiteur/],
  ['courses', /boulang(?:e|é)rie|carrefour|leclerc|auchan|lidl|aldi|intermarch|monoprix|franprix|casino|super ?u\b|hyper ?u\b|u express|picard|biocoop|grand frais|jow\b|naturalia|netto|spar\b|drive|primeur|boucherie|fromager|marche\b|epicerie|la vie claire|cora\b|match\b/],
  ['transport', /total ?energies? (?:station|relais)|^total\b|esso|\bbp\b|shell|avia|station|carburant|sncf|ouigo|ratp|\btam\b|\btcl\b|uber\b|bolt|blablacar|peage|autoroute|vinci|aprr|sanef|parking|indigo|navigo|trainline|lime|velib/],
  ['energie', /\bedf\b|engie|totalenergies electricite|veolia|saur\b|\beau\b|gaz\b|ekwateur|enercoop/],
  ['telecom', /free mobile|\bfree\b|orange|\bsfr\b|bouygues|sosh|red by|prixtel|la poste mobile/],
  ['sante', /pharma|docteur|\bdr\b|medecin|kine|dentist|laboratoire|labo\b|opticien|optique|hopital|clinique|osteo/],
  ['assurances', /assurance|maif|macif|maaf|\baxa\b|allianz|groupama|matmut|\bgmf\b|\bmma\b|generali/],
  ['impots', /dgfip|impot|tresor public|finances publiques/],
  ['enfants', /creche|cantine|periscolaire|nounou|garderie|centre de loisirs/],
  ['logement', /loyer|syndic|foncia|nexity|citya|bricomarche/],
  ['loisirs', /steam|playstation|nintendo|cultura|decathlon|fnac spectacles|ticketmaster|piscine|salle de sport|basic fit|fitness/],
  ['beaute', /coiff|barbier|manucure|ongle|esthetique|institut de beaute|onglerie|epilation|spa\b|sephora|nocibe|marionnaud|yves rocher|kiko|parfumerie|lush\b/],
  ['shopping', /bijou|amazon|fnac|darty|zara|h ?& ?m\b|kiabi|ikea|leroy|castorama|\baction\b|primark|vinted|cdiscount|boulanger\b|galeries|uniqlo|jules|celio|la redoute|shein|temu|aliexpress/],
  ['admin', /avocat|notaire|huissier|frais|commission|cotisation/],
  ['divers', /retrait/]
];
const RX_SANTE = /cpam|ameli|assurance maladie|\bsecu|mutuelle|harmonie|mgen|malakoff|alan\b|swiss ?life|ag2r|apicil|humanis|maaf sante|cpr\b|msa\b/;
const MOTS_IN = [['salaire', /salaire|paie\b|traitement/], ['allocations', /\bcaf\b|alloc|pole emploi|france travail/], ['rembourse', /remb|cpam|ameli|mutuelle|harmonie|avoir/], ['loyers', /loyer/]];
export const cleLibelle = lib => sansAcc(String(lib).toLowerCase()).replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 1 && !/^\d+$/.test(w)).slice(0, 2).join(' ');
export function devineCat(lib, sens, appris = {}) {
  const k = cleLibelle(lib);
  if (k && appris[k] && (sens === 'entree' ? CATS_IN[appris[k].split(':')[0]] : CATS[appris[k]])) return appris[k];
  const t = sansAcc(String(lib).toLowerCase());
  if (sens === 'entree') { const c = (MOTS_IN.find(([, rx]) => rx.test(t)) || ['autre'])[0]; return c === 'rembourse' && RX_SANTE.test(t) ? 'rembourse:sante' : c; }
  return (MOTS.find(([, rx]) => rx.test(t)) || ['divers'])[0];
}

// Mots lus (avec leur position) → lignes de texte, rangées de haut en bas puis de gauche à droite.
// Les icônes (lues comme des symboles isolés ou avec peu de confiance) sont écartées.
export function lignesMots(mots) {
  const W = (mots || []).filter(w => /^[+\-−–]$/.test(w.text) || w.confidence >= 45 && /[\p{L}\d]/u.test(w.text) && !(/^[^\p{L}\d]*\p{L}?[^\p{L}\d]*$/u.test(w.text) && w.text.length <= 3 && !/^[àa]$/i.test(w.text)));
  const hs = W.map(w => w.bbox.y1 - w.bbox.y0).sort((a, b) => a - b), h = hs[Math.floor(hs.length / 2)] || 20;
  const rows = [];
  for (const w of W.sort((a, b) => (a.bbox.y0 + a.bbox.y1) - (b.bbox.y0 + b.bbox.y1))) {
    const cy = (w.bbox.y0 + w.bbox.y1) / 2, R = rows.find(r => Math.abs(r.cy - cy) < h * 0.6);
    if (R) { R.w.push(w); R.cy = (R.cy * (R.w.length - 1) + cy) / R.w.length; } else rows.push({ cy, w: [w] });
  }
  return rows.sort((a, b) => a.cy - b.cy).map(r => r.w.sort((a, b) => a.bbox.x0 - b.bbox.x0).map(w => w.text).join(' ')).join('\n');
}

/* ---------- « Y arriver » : l'écart entre l'objectif d'épargne et le plan, et où le trouver ---------- */
// Effort raisonnable par poste, pour la proposition de Pépite (la personne reste libre d'aller plus loin, jusqu'à zéro).
export const EFFORT_MAX = { midi: 0.3, sorties: 0.25, shopping: 0.25, beaute: 0.2, loisirs: 0.2, cadeaux: 0.2, divers: 0.2, courses: 0.1, transport: 0.1 };
// objectif : ce que la personne veut mettre de côté chaque mois (épargne, placements, provisions) ;
// quot : son quotidien de référence (dépenses réelles moyennes, sinon budgets) ; postes : [{ cat, base }].
export function planObjectif({ objectif, rev, prel, quot, postes = [] }) {
  const capacite = rev - prel - quot, ecart = Math.max(0, objectif - capacite);
  // base0 : le budget avant une première baisse ; l'effort plafond se compte depuis lui, pour ne pas baisser deux fois.
  const L = postes.filter(p => POSTES_BAISSE.includes(p.cat)).map(p => { const b0 = Math.max(p.base0 || 0, p.base); return { ...p, max: Math.floor(b0 * (EFFORT_MAX[p.cat] ?? 0.1) / 1000) * 1000 - (b0 - p.base) }; }).filter(p => p.max >= 1000)
    .sort((a, b) => b.max - a.max);
  const pistes = []; let trouve = 0;
  for (const p of L) {
    if (trouve >= ecart) break;
    const g = Math.min(p.max, Math.ceil((ecart - trouve) / 1000) * 1000);
    pistes.push({ cat: p.cat, base: p.base, cible: p.base - g, gain: g }); trouve += g;
  }
  return { capacite, ecart, pistes, trouve, manque: Math.max(0, ecart - trouve) };
}

/* ---------- vérifier avec le compte : la variation réelle du compte courant face à ce que l'appli a compté ---------- */
// Hypothèse : épargne, placements et provisions vont sur d'autres comptes. ecart < 0 : de l'argent est sorti sans être noté (ou un décalage).
export function verifCompte({ sDebut, sFin, rev, entrees = 0, prel, epargne = 0, depenses = 0 }) {
  const attendu = rev + entrees - prel - epargne - depenses, reel = sFin - sDebut, ecart = reel - attendu;
  return { attendu, reel, ecart, colle: Math.abs(ecart) <= Math.max(2000, Math.round(rev * 0.01)) };
}

/* ---------- inviter à Pépite Cagnotte : rarement, au bon moment, une seule chose à la fois ---------- */
export const INVIT = { attente: 5, affiche: 7, repos: 45, max: 6 }; // jours : avant la première, durée d'affichage, silence entre deux ; nombre total
// Les moments, du plus parlant au plus général. `saison` : [mois-jour, mois-jour], revient chaque année.
const MOMENTS = [
  { id: 'etrennes', saison: ['12-26', '01-20'] },
  { id: 'rentree', saison: ['08-25', '09-25'] },
  { id: 'vacances', saison: ['07-01', '07-25'] },
  { id: 'poche', si: x => x.poche },
  { id: 'marche', si: x => x.marche },
  { id: 'enfants', si: () => true }
];
const joursEntre = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
// x : { today, depuis (inscription), enfants, dejaCagnotte, poche, marche, etat: { id, d, fin, stop, vus } }. Rend { id, nouveau } ou null.
export function invitation(x) {
  const e = x.etat || {}, vus = e.vus || {};
  if (x.dejaCagnotte || !x.enfants || e.stop) return null;
  if (e.id && !e.fin && joursEntre(e.d, x.today) < INVIT.affiche) return { id: e.id, nouveau: false };
  if (joursEntre(x.depuis, x.today) < INVIT.attente || Object.keys(vus).length >= INVIT.max) return null;
  if (e.d && joursEntre(e.d, x.today) < INVIT.repos) return null;
  const md = x.today.slice(5), an = +x.today.slice(0, 4);
  for (const m of MOMENTS) {
    if (!m.saison) { if (m.si(x) && !vus[m.id]) return { id: m.id, nouveau: true }; continue; }
    const [a, z] = m.saison, ok = a <= z ? md >= a && md <= z : md >= a || md <= z; if (!ok) continue;
    const id = `${m.id}-${a > z && md <= z ? an - 1 : an}`; if (!vus[id]) return { id, nouveau: true };
  }
  return null;
}
