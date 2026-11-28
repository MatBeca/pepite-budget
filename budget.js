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
  remboursement: { label: 'Remboursement de dette', ic: '📉', env: 'avenir' },
  immolocatif: { label: 'Investissement locatif (crédit, charges)', ic: '🏢', env: 'avenir' },
  epenfants: { label: 'Épargne des enfants', ic: '🐷', env: 'avenir' },
  placement: { label: 'Placements (bourse, PEA, immobilier, crypto…)', ic: '📈', env: 'avenir' }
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
