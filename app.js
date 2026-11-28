// C'est Pépite Budget, V1 (28/11/2026). Appli web installable, même projet Firebase que l'appli enfants.
import { Idiomorph } from './vendor/idiomorph.esm.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, collection, onSnapshot, setDoc, updateDoc, addDoc, deleteDoc, getDocs, writeBatch, increment, arrayUnion, deleteField } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { firebaseConfig, CONTACT } from './config.js';
import { privacyHTML, PRIVACY_VERSION } from './legal.js';
import { MASC, BODY, MINI, MINI_D } from './mascot.js';
import * as B from './budget.js';
import { MATS, matSVG, mystSVG } from './pepites.js';

const VERSION = 'v1.6.0';
const $app = document.getElementById('app');
const N = ' ';

/* ---------- utilitaires ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const EUR = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const EUR0 = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, minimumFractionDigits: 0 });
const eu = (c, round) => (round || c % 100 === 0 ? EUR0 : EUR).format(c / 100);
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
const money = (c, cls = '', round) => `<span class="mny ${cls} ${discret && !reveal ? 'mask' : ''}">${eu(c, round)}</span>`;
const today = () => B.key(new Date());
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const dLong = k => { const d = B.parse(k); return `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`; };
const MOISC = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const dShort = k => { const d = B.parse(k); return `${d.getDate()} ${MOISC[d.getMonth()]}`; };
const dDay = k => `le ${B.parse(k).getDate()}`;
const parseEuro = s => { const t = String(s || '').replace(/[\s  €]/g, '').replace('.', ','); if (!/^\d+(,\d{0,2})?$/.test(t)) return null; return B.toCents(t); };
const inEuro = c => c ? String(c / 100).replace('.', ',') : '';
const parseSigned = s => { const neg = /^\s*[-−]/.test(String(s || '')); const v = parseEuro(String(s || '').replace(/^\s*[-−]/, '')); return v == null ? null : neg ? -v : v; };
const typo = h => h.replace(/ ([:;!?»])/g, `${N}$1`).replace(/« /g, `«${N}`);
const ls = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

/* ---------- mascotte (même code que l'appli enfants) ---------- */
const MVB = { full: '22 24 172 140', tight: '31 45 152 118', wide: '8 16 186 148' };
if (!document.getElementById('pcpm')) document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><clipPath id="pcp"><path d="${BODY}"/></clipPath><clipPath id="pcpm"><path d="${MINI_D}"/></clipPath></defs></svg>`);
const POSES = { rest: [52.5, 146, 0, 1], wave: [38, 92, 30, 1.05], point: [42, 126, -30, 1], chalk: [40, 124, -40, 1], coin: [42, 150, 0, 1], flag: [38, 100, 10, 1], heart: [50, 146, 0, 1], bite: [116, 144, -25, 1], mouth: [106, 140, 0, 1.1] };
const PROPS = {
  point: '<path d="M46,122 L24,44" stroke="#7A4B00" stroke-width="7" stroke-linecap="round"/><path d="M46,122 L24,44" stroke="#D08A3E" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="44" r="4.5" fill="#fff" stroke="#7A4B00" stroke-width="2.5"/>',
  coin: '<circle cx="33" cy="124" r="16" fill="#D9DCE6" stroke="#5A5870" stroke-width="3"/><circle cx="33" cy="124" r="9.5" fill="#F5B323" stroke="#B07A00" stroke-width="2"/>',
  flag: '<path d="M40,102 L32,26" stroke="#7A4B00" stroke-width="4.5" stroke-linecap="round"/><path class="mflag" d="M33,28 Q48,30 62,38 Q48,44 35,50 Z" fill="#13A05A" stroke="#0B7440" stroke-width="2.5" stroke-linejoin="round"/>'
};
const WIDE = ['wave', 'point', 'coin', 'flag'];
const DEFPOSE = { 'cest-pepite': 'flag', etonnee: 'mouth', peur: 'bite', 'clin-doeil': 'point', fiere: 'wave' };
const ARM = (pose = 'rest') => { if (pose === 'none') return ''; const [x, y, r, k] = POSES[pose] || POSES.rest; return `<g class="marm p-${pose}">${PROPS[pose] || ''}<g transform="translate(${x} ${y}) rotate(${r}) scale(${k}) translate(-52.5 -146)">${MINI}</g></g>`; };
const MASCOT = (expr = 'contente', cls = '', pose, vb = 'full') => {
  const p = pose || DEFPOSE[expr] || 'rest', v = WIDE.includes(p) && vb !== 'wide' ? 'wide' : vb;
  return `<svg class="masc ${cls}" viewBox="${MVB[v]}" aria-hidden="true">${MASC[expr] || MASC.contente}${ARM(p)}</svg>`;
};

/* ---------- état ---------- */
let auth, db, user = null, authReady = false;
let F = null, fLoaded = false, OPS = [], RECS = [], subs = [], subsF = [], opsOk = false, recsOk = false;
let KIDS = null; // enfants de l'appli C'est Pépite sur le même compte (lecture seule)
let view = 'home', sheet = null, toast = null, toastT = null, histTab = 'ops', filt = { env: 'tout', q: '' };
let loginMode = 'in', form = { email: '', pw: '', ok: false, err: '', busy: false };
let ob = null, padS = null, arm = null, showCalc = false;
let theme = ls.get('pb-theme', 'light'), discret = ls.get('pb-discret', '0') === '1', reveal = false, revealT = null;
let pinHash = ls.get('pb-pin', ''), unlocked = !pinHash, pinBuf = '', pinErr = false;
let route = location.hash.slice(1);
// Installation sur l'écran d'accueil
const UA = navigator.userAgent, isIOS = /iPhone|iPad|iPod/i.test(UA) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(UA));
const isMobile = isIOS || /Android/i.test(UA);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let installEv = null, installHide = ls.get('pb-install-off', '') === '1';
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; render(); });
addEventListener('appinstalled', () => { installEv = null; installHide = true; render(); });
const installCard = () => (!isMobile || standalone() || installHide) ? '' : `<section class="card install"><div class="say">${MASCOT('contente', 'hm', 'wave')}<p>Installez l'appli sur votre écran d'accueil : elle s'ouvrira en plein écran, comme les autres, et le raccourci « Ajouter une dépense » sera disponible.</p></div><div class="row">${installEv ? '<button class="btn sm" data-act="install">Installer</button>' : `<button class="btn sm" data-act="installhow">Comment faire ?</button>`}<button class="btn ghost sm" data-act="installoff">Plus tard</button></div></section>`;
const params = new URLSearchParams(location.search);
let pendingAdd = params.has('add');
document.documentElement.dataset.theme = theme;

const fid = () => user.uid;
const fRef = () => doc(db, 'foyers', fid());
const col = n => collection(db, 'foyers', fid(), n);

/* ---------- Firebase ---------- */
try {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  onAuthStateChanged(auth, u => {
    user = u; authReady = true;
    subs.forEach(f => f()); subsF.forEach(f => f()); subs = []; subsF = [];
    F = null; fLoaded = false; OPS = []; RECS = []; KIDS = null; opsOk = false; recsOk = false;
    if (u) {
      subs.push(onSnapshot(doc(db, 'familles', u.uid), s => {
        KIDS = s.exists() ? (s.data().kids || []).map(k => ({ id: k.id, name: k.name || 'Enfant', weekly: Number(k.weekly) || 0, test: !!k.test })).filter(k => k.weekly > 0) : [];
        syncPoche(); render();
      }, () => { KIDS = []; }));
      subs.push(onSnapshot(fRef(), s => {
        F = s.exists() ? { id: s.id, ...s.data() } : null; fLoaded = true;
        if (F?.reglages) F.reglages.cycle = 'paie'; // le chiffre du jour va toujours de paie à paie ; le suivi, lui, se fait au mois civil
        if (F && !subsF.length) listenFoyer();
        if (!F) ob = ob || loadOb() || newOb();
        afterData();
      }, e => { console.error(e); fLoaded = true; render(); }));
    }
    render();
  });
} catch (e) { console.error(e); authReady = true; }

function listenFoyer() {
  subsF.push(onSnapshot(col('operations'), s => { opsOk = true; OPS = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.creeLe || 0) - (a.creeLe || 0)); afterData(); }));
  subsF.push(onSnapshot(col('recurrences'), s => { recsOk = true; RECS = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.estPaie ? 1 : 0) - (a.estPaie ? 1 : 0) || (a.sens < b.sens ? -1 : 1) || b.montant - a.montant); syncPoche(); afterData(); }));
  usage('ouvertures');
}

/* ---------- mesure d'usage (désactivable) ---------- */
function weekKey(k = today()) { const d = B.parse(k); const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return `${t.getUTCFullYear()}-S${String(Math.ceil(((t - y0) / 86400000 + 1) / 7)).padStart(2, '0')}`; }
function usage(field, extra = {}) {
  if (!user || !F || F.statsOff) return;
  setDoc(doc(db, 'foyers', fid(), 'usage', weekKey()), { [field]: increment(1), jours: arrayUnion(today()), ...extra }, { merge: true }).catch(() => {});
}

/* ---------- données dérivées ---------- */
const envMap = () => F?.reglages?.envMap || {};
const curCycle = () => B.cycleOf(today(), F.reglages.jourPaie, F.reglages.cycle);
// Suivi au mois civil. La paie reçue à partir du 20 et le virement de son rituel comptent pour le mois suivant.
let memoS = { o: null, r: null, v: [] };
const opsM = () => { if (memoS.o !== OPS || memoS.r !== RECS) memoS = { o: OPS, r: RECS, v: B.opsSuivi(OPS, RECS.filter(r => r.estPaie).map(r => r.id)) }; return memoS.v; };
const curMois = () => ({ start: B.debutMois(today()), next: B.moisSuivant(today()) });
const debutSuivi = () => B.key(new Date(F.creeLe || Date.now()));
const moyDispo = () => { const d = debutSuivi(); return B.moisSuivant(d.endsWith('-01') ? d : B.moisSuivant(d)); };
const nomMois = (k, an) => { const d = B.parse(k); return MOIS[d.getMonth()] + (an ? ' ' + d.getFullYear() : ''); };
const rituelOf = k => (F.rituels || {})[k] || {};
const paieRec = () => RECS.find(r => r.estPaie && r.actif !== false);
// Une opération régulière est automatique (prélèvement, virement) sauf si on a choisi de la valider à la main.
// Par défaut, l'argent de poche se valide à la main : on le donne souvent soi-même.
const estPoche = r => r.categorie === 'enfants' && /poche/i.test(r.libelle || '');
const isAuto = r => r.manuel != null ? !r.manuel : !estPoche(r);
const AVENIR_CATS = ['remboursement', 'immolocatif', 'epenfants'];
const avenirEngage = () => RECS.filter(r => r.sens === 'sortie' && AVENIR_CATS.includes(r.categorie)).reduce((s, r) => s + B.mensuel(r), 0);
function obAvenirEngage() {
  return CHARGES.filter(c => ob.ch[c.k].on && (!c.kid || ob.kids) && AVENIR_CATS.includes(c.cat)).reduce((s, c) => s + (parseEuro(ob.ch[c.k].m) || 0), 0)
    + ob.extra.filter(x => AVENIR_CATS.includes(x.cat)).reduce((s, x) => s + (parseEuro(x.m) || 0), 0);
}
const virPropose = (rev, pct, engage) => Math.max(0, Math.round((rev * pct / 100 - engage) / 1000) * 1000);
// Capacité d'épargne réelle : revenus − toutes les charges régulières − vie courante (courses, carburant, sorties…).
const floor10 = c => Math.max(0, Math.floor(c / 1000) * 1000);
const virCalc = (rev, pct, engage, fixes, vie) => vie == null ? virPropose(rev, pct, engage) : Math.min(virPropose(rev, pct, engage), floor10(rev - fixes - vie));
// Vie courante mesurée : moyenne des dépenses notées à la main sur les cycles complets (null s'il n'y en a pas encore).
function vieMesuree() {
  if (!F) return null;
  const debut = B.key(new Date(F.creeLe || Date.now()));
  const cs = moisComplets(3);
  if (!cs.length) return null;
  const tot = cs.reduce((t, c) => t + OPS.filter(o => o.date >= c.start && o.date < c.next && o.sens === 'sortie' && !o.recurrenceId && o.categorie !== 'ajustement').reduce((x, o) => x + o.montant, 0), 0);
  return Math.round(tot / cs.length);
}
const vieRef = () => vieMesuree() ?? (F?.reglages?.vieCourante ?? null);
function targets() {
  const b = B.budgets(F, RECS);
  const remb = avenirEngage();
  return { essentiel: b.essentiel, plaisir: b.plaisir, avenir: (F.reglages.virement || 0) + remb };
}
function calc() {
  const c = curCycle();
  return B.chiffreDuJour({ F, ops: OPS, recs: RECS, today: today(), rituel: rituelOf(c.start) });
}
const besoin = () => B.besoinMensuel(F, RECS);
const epargne = () => F.epargne || 0;

/* ---------- l'escalier ---------- */
function marches() {
  const E = F.escalier || {}, bm = besoin(), ep = epargne(), nMois = F.reglages.moisCoussin || 3;
  const objM2 = bm, objM3 = bm * nMois;
  const rits = Object.entries(F.rituels || {}).filter(([, r]) => r.fait);
  const cycleSansNeg = rits.some(([k]) => { const prev = B.cycleOf(B.addDays(k, -1), F.reglages.jourPaie, F.reglages.cycle).start; return prev >= B.key(new Date(F.creeLe || 0)) && !(F.neg || {})[prev]; });
  const serie = B.serieMax(OPS, F.jours0 || []);
  const M = [
    { n: 1, titre: 'Y voir clair', but: 'Savoir où passe votre argent.', actions: [
      { id: 'revenus', t: 'Renseigner vos revenus', auto: !!paieRec() },
      { id: 'charges', t: 'Renseigner vos prélèvements', auto: RECS.some(r => r.sens === 'sortie') },
      { id: 'sept', t: 'Noter vos dépenses 7 jours d\'affilée (un jour sans dépense compte, s\'il est déclaré)', auto: serie >= 7, prog: `${Math.min(serie, 7)} / 7` },
      { id: 'abos', t: 'Faire le tour de vos abonnements', manual: 'abos' },
      { id: 'rituel', t: 'Faire votre premier rituel du jour de paie', auto: rits.length > 0 }
    ] },
    { n: 2, titre: 'Un mois d\'avance', but: `Mettre de côté un mois de dépenses essentielles, soit ${eu(objM2, true)}, pour ne plus dépendre du découvert.`, obj: objM2, actions: [
      { id: 'auto', t: 'Mettre de côté dès la paie, au rituel ou par un virement programmé', auto: Object.values(F.rituels || {}).some(r => r.epargne === true) },
      { id: 'noneg', t: 'Finir un cycle sans chiffre du jour négatif', auto: cycleSansNeg },
      ...[25, 50, 75, 100].map(p => ({ id: 'p' + p, t: p < 100 ? `Atteindre ${p} % de l'objectif` : 'Atteindre l\'objectif', auto: objM2 > 0 && ep >= objM2 * p / 100 }))
    ] },
    { n: 3, titre: 'Le coussin', but: `Garder ${nMois} mois de dépenses essentielles de côté, soit ${eu(objM3, true)}, pour faire face aux imprévus.`, obj: objM3, actions: [
      { id: 'mois', t: 'Choisir la taille de votre coussin (3 à 6 mois)', manual: 'mois' },
      { id: 'fiche', t: 'Lire la fiche « Où ranger une épargne de précaution »', manual: 'fiche' },
      { id: 'un', t: 'Atteindre 1 mois', auto: bm > 0 && ep >= bm },
      { id: 'deux', t: 'Atteindre 2 mois', auto: bm > 0 && ep >= bm * 2 },
      { id: 'obj', t: `Atteindre ${nMois} mois`, auto: bm > 0 && ep >= objM3 }
    ] }
  ];
  for (const m of M) {
    const st = (E['m' + m.n] || {}).actions || {};
    m.actions.forEach(a => { a.done = !!st[a.id] || !!a.auto; a.date = st[a.id]; });
    // Marches 2 et 3 : acquises d'office si l'épargne disponible atteint déjà l'objectif.
    m.acquise = !!m.obj && ep >= m.obj;
    m.done = m.actions.every(a => a.done) || m.acquise;
    m.ok = (E['m' + m.n] || {}).ok;
    m.parEpargne = !!(E['m' + m.n] || {}).parEpargne;
  }
  return M;
}
const marcheCourante = M => M.find(m => !m.ok) || null;

/* ---------- les pépites (badges), même collection que l'appli enfants ---------- */
const PEPS = [
  ['Débuts', [
    ['premiere', 'paie1', 'Premier pas', 'Noter une première dépense'],
    ['zero', 'chance', 'Zéro dépense', 'Déclarer une journée sans aucune dépense'],
    ['sept', 's3', 'Une semaine', 'Noter ses dépenses 7 jours d\'affilée'],
    ['quatorze', 's5', 'Deux semaines', 'Noter ses dépenses 14 jours d\'affilée'],
    ['trente', 's10', 'Un mois entier', 'Noter ses dépenses 30 jours d\'affilée'],
    ['cent', 'p10', 'Cent', 'Noter 100 dépenses']]],
  ['Rituel du jour de paie', [
    ['rit1', 'gain1', 'Premier rituel', 'Faire un premier rituel du jour de paie'],
    ['ritep', 'cap2', 'Payé en premier', 'Faire le virement d\'épargne pendant le rituel'],
    ['rit3', 's15', 'Trois paies', '3 rituels d\'affilée'],
    ['rit6', 's26', 'Six paies', '6 rituels d\'affilée'],
    ['rit12', 's52', 'Une année', '12 rituels d\'affilée']]],
  ['Budget tenu', [
    ['noneg', 'calme', 'Sans découvert', 'Finir un cycle sans chiffre du jour négatif'],
    ['plaisir', 'bonus1', 'Plaisir maîtrisé', 'Finir un mois avec l\'enveloppe Plaisir dans les clous'],
    ['trois', 'trois', 'Trois mois', '3 mois d\'affilée avec Essentiel et Plaisir dans les clous'],
    ['recal4', 'recu1', 'Bien calé', 'Faire 4 points du solde'],
    ['precis', 'style', 'Au centime près', 'Un point du solde juste à 10 € près'],
    ['abos', 'savant', 'Grand ménage', 'Faire le tour de ses abonnements']]],
  ['L\'escalier', [
    ['m1', 'lecon1', 'Y voir clair', 'Franchir la marche 1'],
    ['m2', 'projet0', 'Un mois d\'avance', 'Franchir la marche 2'],
    ['m3', 's78', 'Le coussin', 'Franchir la marche 3']]],
  ['Épargne', [
    ['ep1000', 'de1', 'Mille', 'Avoir 1 000 € d\'épargne disponible'],
    ['ep1m', 'cap', 'Un mois de côté', 'Un mois de dépenses essentielles de côté'],
    ['ep3m', 'p25', 'Trois mois', 'Trois mois de dépenses essentielles de côté'],
    ['ep5000', 'cap4', 'Cinq mille', 'Avoir 5 000 € d\'épargne disponible'],
    ['ep6m', 'p50', 'Six mois', 'Six mois de dépenses essentielles de côté'],
    ['ep10000', 'cap5', 'Dix mille', 'Avoir 10 000 € d\'épargne disponible']]],
  ['Savoir et famille', [
    ['fiche', 'lecon3', 'Bien informé', 'Lire la fiche sur l\'épargne de précaution'],
    ['poche', 'projet', 'En famille', 'Relier l\'argent de poche à l\'appli C\'est Pépite'],
    ['installe', 'six', 'À portée de main', 'Installer l\'appli sur l\'écran d\'accueil'],
    ['collec', 'collec', 'Collectionneur', 'Gagner 20 pépites']]]
];
const PEP = Object.fromEntries(PEPS.flatMap(([, l]) => l.map(([id, mat, t, c]) => [id, { id, mat, t, c }])));
const pepSVG = (id, cls = 'pep') => `<svg class="${cls}" viewBox="2 8 60 52" aria-hidden="true">${matSVG(MATS[PEP[id].mat])}</svg>`;
const mystPep = (cls = 'pep') => `<svg class="${cls}" viewBox="2 8 60 52" aria-hidden="true">${mystSVG()}</svg>`;
function pepCheck() {
  const E = F.escalier || {}, M = marches(), bm = besoin(), ep = epargne(), t = targets();
  const manual = OPS.filter(o => !o.recurrenceId && o.sens === 'sortie' && o.categorie !== 'ajustement');
  const serie = B.serieMax(OPS, F.jours0 || []), rits = Object.values(F.rituels || {}).filter(r => r.fait), rs = rituelSerie();
  // Seuls les cycles complets comptent : pas le cycle entamé à l'inscription.
  const debut = B.key(new Date(F.creeLe || Date.now())), done = moisComplets(12).filter(c => c.n > 0), doneP = cyclesPasses(14).slice(1).filter(c => c.n > 0 && c.start >= debut);
  const ok = c => (!t.essentiel || c.dep.essentiel <= t.essentiel) && (!t.plaisir || c.dep.plaisir <= t.plaisir);
  const c = {
    zero: (F.jours0 || []).length >= 1, premiere: manual.length >= 1, sept: serie >= 7, quatorze: serie >= 14, trente: serie >= 30, cent: manual.length >= 100,
    rit1: rits.length >= 1, ritep: rits.some(r => r.epargne === true), rit3: rs >= 3, rit6: rs >= 6, rit12: rs >= 12,
    noneg: doneP.some(x => !(F.neg || {})[x.start]), plaisir: done.some(x => t.plaisir && x.dep.plaisir <= t.plaisir),
    trois: done.length >= 3 && done.slice(0, 3).every(ok), recal4: (F.recalN || 0) >= 4, precis: !!F.recalPrecis,
    abos: !!((E.m1 || {}).actions || {}).abos,
    m1: !!M[0].ok, m2: !!M[1].ok, m3: !!M[2].ok,
    ep1000: ep >= 100000, ep5000: ep >= 500000, ep10000: ep >= 1000000,
    ep1m: bm > 0 && ep >= bm, ep3m: bm > 0 && ep >= bm * 3, ep6m: bm > 0 && ep >= bm * 6,
    fiche: !!((E.m3 || {}).actions || {}).fiche, poche: RECS.some(r => r.lienPepite), installe: standalone()
  };
  const have = { ...(F.pepites || {}) };
  const n = Object.keys(PEP).filter(id => have[id] || c[id]).length;
  c.collec = n >= 20;
  return Object.keys(PEP).filter(id => c[id] && !have[id]);
}
let pepQueue = [], pepSyncing = false;
function syncPepites() {
  if (!F || pepSyncing) return;
  const nw = pepCheck();
  if (!nw.length) return;
  pepSyncing = true;
  const up = Object.fromEntries(nw.map(id => [`pepites.${id}`, today()]));
  updateDoc(fRef(), up).catch(console.error).finally(() => { pepSyncing = false; });
  pepQueue.push(...nw);
}
function showPepites() { if (marcheQ && !sheet && unlocked) { sheet = { t: 'marche', ns: marcheQ }; marcheQ = null; return; } if (pepQueue.length && !sheet && unlocked) { sheet = { t: 'peps', ids: [...new Set(pepQueue)] }; pepQueue = []; } }

// Enregistre les actions automatiques une fois atteintes (une action gagnée reste gagnée) et les marches franchies.
let syncing = false, marcheQ = null;
function syncEscalier() {
  if (!F || syncing || !fLoaded) return;
  const M = marches(), up = {};
  const nouv = [];
  let prevOk = true;
  for (const m of M) {
    const st = ((F.escalier || {})['m' + m.n] || {}).actions || {};
    for (const a of m.actions) if (a.auto && !st[a.id]) up[`escalier.m${m.n}.actions.${a.id}`] = today();
    // Les marches d'habitudes se franchissent dans l'ordre ; celles d'épargne dès que l'objectif est atteint.
    if (m.done && !m.ok && (prevOk || m.acquise)) {
      up[`escalier.m${m.n}.ok`] = today();
      if (m.acquise && !m.actions.every(a => a.done)) up[`escalier.m${m.n}.parEpargne`] = true;
      nouv.push(m.n);
    }
    prevOk = prevOk && (m.ok || nouv.includes(m.n));
  }
  if (Object.keys(up).length) { syncing = true; updateDoc(fRef(), up).catch(console.error).finally(() => { syncing = false; }); }
  if (nouv.length) { if (!sheet) sheet = { t: 'marche', ns: nouv }; else marcheQ = nouv; }
}

// Garde la trace d'un cycle passé sous zéro (pour l'action « finir un cycle sans chiffre négatif »).
function trackNeg() {
  if (!F || !fLoaded) return;
  const c = calc(), paie = paieRec();
  // Le jour de paie, tant que le salaire n'est pas confirmé, le chiffre est faussement négatif : on ne le compte pas.
  if (paie && B.pending([paie], OPS, c.start, c.next, B.depuisOf(F)).some(p => p.d <= today())) return;
  if (c.parJour < 0 && !(F.neg || {})[c.start]) updateDoc(fRef(), { [`neg.${c.start}`]: true }).catch(() => {});
}

let autoBusy = false;
async function autoOps() {
  if (autoBusy || !F) return;
  const from = B.prevStart(today(), F), to = B.addDays(today(), 1);
  const due = B.pending(RECS.filter(isAuto), OPS, from, to, B.depuisOf(F));
  if (!due.length) return;
  autoBusy = true;
  try {
    const b = writeBatch(db);
    for (const { r, d } of due) b.set(doc(col('operations'), `${r.id}@${d}`), { sens: r.sens, montant: r.montant, categorie: r.categorie, date: d, note: r.libelle, recurrenceId: r.id, occ: d, auteur: user.uid, creeLe: Date.now(), via: 'auto' });
    await b.commit();
  } catch (e) { console.error(e); } finally { autoBusy = false; }
}
function afterData() {
  if (F && pendingAdd && unlocked) { pendingAdd = false; openPad({ via: 'raccourci' }); history.replaceState(null, '', location.pathname + location.hash); }
  if (F && opsOk && recsOk) { autoOps(); maybeGuide(); syncEscalier(); trackNeg(); syncPepites(); showPepites(); }
  render();
}

/* ---------- premier lancement ---------- */
const CHARGES = [
  { k: 'logement', l: 'Loyer ou crédit immobilier', cat: 'logement', j: 1 },
  { k: 'energie', l: 'Électricité et gaz', cat: 'energie', j: 10 },
  { k: 'copro', l: 'Charges de copropriété', cat: 'logement', j: 1 },
  { k: 'eau', l: 'Eau (si facturée à part)', cat: 'energie', j: 15 },
  { k: 'telecom', l: 'Internet et mobile', cat: 'telecom', j: 8 },
  { k: 'assurances', l: 'Assurances (habitation, auto, santé, crédit)', cat: 'assurances', j: 5 },
  { k: 'transport', l: 'Transport (abonnement, leasing)', cat: 'transport', j: 1 },
  { k: 'abonnements', l: 'Abonnements (un total suffit, vous les détaillerez ensuite)', cat: 'abonnements', j: 15 },
  { k: 'impots', l: 'Impôts mensualisés', cat: 'impots', j: 15 },
  { k: 'credit', l: 'Crédit à la consommation', cat: 'remboursement', j: 5 },
  { k: 'creche', l: 'Crèche ou assistante maternelle', cat: 'enfants', j: 5, kid: true },
  { k: 'ecole', l: 'École (cantine, garderie, études)', cat: 'enfants', j: 10, kid: true },
  { k: 'loisirsenf', l: 'Loisirs des enfants (sport, musique…)', cat: 'enfants', j: 10, kid: true },
  { k: 'poche', l: 'Argent de poche (total par mois)', cat: 'enfants', j: 5, kid: true },
  { k: 'epenfants', l: 'Épargne pour les enfants (livrets, total par mois)', cat: 'epenfants', j: 5, kid: true }
];
const ABOS = ['Streaming vidéo', 'Musique', 'Amazon Prime', 'Stockage en ligne', 'Assistant IA', 'Presse', 'Salle de sport', 'Box TV', 'Jeux vidéo', 'Applis', 'Dons mensuels'];
const RCATS = ['loyers', 'allocations', 'salaire', 'autre'];
const XCATS = ['logement', 'immolocatif', 'remboursement', 'epenfants', 'energie', 'assurances', 'transport', 'enfants', 'sante', 'telecom', 'abonnements', 'impots', 'divers'];
function newOb() {
  return { step: 0, paie: '', jour: '5', paie2: '', jour2: '5', ch: Object.fromEntries(CHARGES.map(c => [c.k, { on: false, m: '', j: String(c.j) }])), extra: [], rin: [], kids: false, vc: {}, solde: '', ep: '', rep: null, vir: null, ok: false, err: '' };
}
// Le brouillon du premier lancement est gardé sur le téléphone : une mise à jour ou un rechargement ne l'efface pas.
const obKey = () => 'pb-ob-' + (user?.uid || '');
function saveOb() { if (ob && user) ls.set(obKey(), JSON.stringify({ ...ob, err: '' })); }
function loadOb() { try { const o = JSON.parse(ls.get(obKey(), '') || 'null'); return o && o.ch ? { ...newOb(), ...o, ch: { ...newOb().ch, ...o.ch }, extra: o.extra || [], rin: o.rin || [], vc: o.vc || {} } : null; } catch (e) { return null; } }
// Argent de poche repris de l'appli enfants : paie hebdomadaire de chaque enfant, ramenée au mois.
// Enfants exclus du calcul : par défaut ceux en mode test dans l'appli enfants ; modifiable dans le budget.
const pocheExclus = () => (F ? F.reglages.pocheExclus : ob?.pocheExclus) ?? (KIDS || []).filter(k => k.test).map(k => k.id);
const kidsInclus = () => (KIDS || []).filter(k => !pocheExclus().includes(k.id));
const pocheMois = () => Math.round(kidsInclus().reduce((s, k) => s + k.weekly * 100, 0) * 52 / 12);
const pocheTxt = () => kidsInclus().map(k => `${esc(k.name)} ${eu(Math.round(k.weekly * 100))}`).join(', ') || 'aucun enfant retenu';
const kidsChecks = act => (KIDS || []).map(k => `<label class="chk kidc"><input type="checkbox" data-act="${act}" data-id="${esc(k.id)}" ${pocheExclus().includes(k.id) ? '' : 'checked'}><span>${esc(k.name)} · ${eu(Math.round(k.weekly * 100))} par semaine${k.test ? ' <small class="tag">mode test</small>' : ''}</span></label>`).join('');
function syncPoche() {
  if (!F || !KIDS || !KIDS.length) return;
  const r = RECS.find(x => x.lienPepite), m = pocheMois();
  if (r && r.montant !== m) updateDoc(doc(col('recurrences'), r.id), { montant: m }).catch(() => {});
}
function obNums() {
  const rev = (parseEuro(ob.paie) || 0) + (parseEuro(ob.paie2) || 0) + (ob.rin || []).reduce((s, x) => s + (parseEuro(x.m) || 0), 0);
  const fixes = CHARGES.filter(c => ob.ch[c.k].on && (!c.kid || ob.kids)).reduce((s, c) => s + (c.k === 'poche' && KIDS?.length ? pocheMois() : parseEuro(ob.ch[c.k].m) || 0), 0) + ob.extra.reduce((s, x) => s + (parseEuro(x.m) || 0), 0);
  return { rev, fixes };
}
function obDefaultRep() {
  const { rev, fixes } = obNums();
  let ess = 50;
  if (rev > 0) ess = Math.max(50, Math.min(90, Math.ceil(fixes / rev * 100 / 5) * 5));
  const av = ess >= 80 ? 5 : ess >= 70 ? 10 : 20;
  return { essentiel: ess, plaisir: Math.max(0, 100 - ess - av), avenir: av };
}

function obChoisir(id) {
  const d = B.diagnostic(obDiagIn()), p = d.profils.find(x => x.id === id) || d.profils[0];
  ob.prof = p.id; ob.rep = B.repartitionPour(d, p.pct); ob.vir = inEuro(p.vir) || '0';
}
async function finishOb() {
  const { rev } = obNums(), rep = ob.rep || obDefaultRep();
  const vir = ob.vir != null ? (parseEuro(ob.vir) || 0) : virCalc(rev, rep.avenir, obAvenirEngage(), obNums().fixes, vcTotal(ob.vc));
  const jour = Math.min(31, Math.max(1, parseInt(ob.jour, 10) || 5));
  if (!ob.ok) { ob.err = 'Merci d\'accepter la politique de confidentialité pour continuer.'; return render(); }
  const now = Date.now(), b = writeBatch(db);
  b.set(fRef(), {
    membres: [user.uid], familleEnfants: '', creeLe: now, version: VERSION,
    consentement: { date: now, version: PRIVACY_VERSION },
    reglages: { jourPaie: jour, cycle: 'paie', profil: ob.prof || null, repartition: rep, moisCoussin: 3, virement: vir, vieCourante: vcTotal(ob.vc), budgetsCat: vcToCents(ob.vc), envMap: {}, pocheExclus: pocheExclus() },
    ancrage: { solde: parseSigned(ob.solde) || 0, ts: now }, recaleLe: today(),
    epargne: parseEuro(ob.ep) || 0, escalier: {}, rituels: {}, neg: {}, statsOff: false
  });
  const add = r => b.set(doc(col('recurrences')), { actif: true, frequence: 'mensuelle', creeLe: now, ...r });
  if (parseEuro(ob.paie)) add({ libelle: 'Salaire', sens: 'entree', montant: parseEuro(ob.paie), categorie: 'salaire', jour, estPaie: true });
  if (parseEuro(ob.paie2)) add({ libelle: 'Second revenu', sens: 'entree', montant: parseEuro(ob.paie2), categorie: 'salaire', jour: Math.min(31, Math.max(1, parseInt(ob.jour2, 10) || jour)), estPaie: false });
  for (const x of ob.rin || []) if (parseEuro(x.m)) add({ libelle: (x.l || '').trim() || B.CATS_IN[x.cat]?.label || 'Revenu', sens: 'entree', montant: parseEuro(x.m), categorie: x.cat || 'autre', jour: Math.min(31, Math.max(1, parseInt(x.j, 10) || 1)), estPaie: false });
  for (const c of CHARGES) { const v = ob.ch[c.k]; if (c.kid && !ob.kids) continue;
    if (c.k === 'poche' && KIDS?.length) { if (v.on && pocheMois()) add({ libelle: 'Argent de poche (C\'est Pépite)', sens: 'sortie', montant: pocheMois(), categorie: 'enfants', jour: Math.min(31, Math.max(1, parseInt(v.j, 10) || jour)), lienPepite: true }); continue; }
    if (v.on && parseEuro(v.m)) add({ libelle: c.l.replace(/ \(.*\)$/, ''), sens: 'sortie', montant: parseEuro(v.m), categorie: c.cat, jour: Math.min(31, Math.max(1, parseInt(v.j, 10) || c.j)) }); }
  for (const x of ob.extra) if (parseEuro(x.m)) add({ libelle: (x.l || '').trim() || B.CATS[x.cat]?.label || 'Charge', sens: 'sortie', montant: parseEuro(x.m), categorie: x.cat || 'divers', jour: Math.min(31, Math.max(1, parseInt(x.j, 10) || 1)) });
  try { await b.commit(); ob = null; ls.set(obKey(), ''); sheet = { t: 'bienvenue' }; } catch (e) { console.error(e); ob.err = 'Enregistrement impossible. Vérifiez votre connexion et réessayez.'; }
  render();
}

/* ---------- saisie ---------- */
function openPad(o = {}) {
  padS = { buf: '', sens: 'sortie', date: today(), note: '', all: false, editId: null, cat: null, env: null, via: 'pave', ...o };
  sheet = { t: 'pad' };
  render();
}
function editOp(op) {
  openPad({ buf: inEuro(op.montant), sens: op.sens === 'entree' ? 'entree' : op.sens === 'epargne' ? 'sortie' : 'sortie', date: op.date, note: op.note || '', editId: op.id, cat: op.sens === 'epargne' ? 'epargne' : op.categorie, env: op.env || null });
}
async function savePad(cat) {
  const m = B.toCents(padS.buf);
  if (!m) { flash('Indiquez d\'abord un montant.'); return; }
  const sens = cat === 'epargne' ? 'epargne' : padS.sens;
  const data = { sens, montant: m, categorie: cat, date: padS.date, note: padS.note.trim().slice(0, 140), env: sens === 'sortie' && padS.env && padS.env !== (envMap()[cat] || (B.CATS[cat] || {}).env) ? padS.env : null };
  const lbl = cat === 'epargne' ? B.CAT_EPARGNE.label : (B.CATS[cat] || B.CATS_IN[cat] || {}).label || cat;
  try {
    if (padS.editId) {
      const old = OPS.find(o => o.id === padS.editId);
      await updateDoc(doc(col('operations'), padS.editId), data);
      if (old && old.sens === 'epargne' && sens !== 'epargne') updateDoc(fRef(), { epargne: increment(-old.montant) });
      else if (old && sens === 'epargne') updateDoc(fRef(), { epargne: increment(m - (old.sens === 'epargne' ? old.montant : 0)) });
      sheet = null; flash('Modifié');
    } else {
      const ref = await addDoc(col('operations'), { ...data, auteur: user.uid, creeLe: Date.now(), via: padS.via });
      if (sens === 'epargne') updateDoc(fRef(), { epargne: increment(m) });
      usage('saisies', padS.via === 'raccourci' ? { raccourci: increment(1) } : {});
      sheet = null;
      flash(`${lbl} · ${eu(m)}`, 'Enregistré', { act: 'undo', id: ref.id, ep: sens === 'epargne' ? m : 0 });
    }
  } catch (e) { console.error(e); flash('Enregistrement impossible.'); }
  render();
}

/* ---------- échéances et rituel ---------- */
async function confirmOcc(rid, d, montant) {
  const r = RECS.find(x => x.id === rid); if (!r) return;
  const m = montant ?? r.montant;
  await addDoc(col('operations'), { sens: r.sens, montant: m, categorie: r.categorie, date: d <= today() ? d : today(), note: r.libelle, recurrenceId: rid, occ: d, auteur: user.uid, creeLe: Date.now(), via: 'echeance' });
  if (r.estPaie) {
    await updateDoc(fRef(), { [`rituels.${d}.montant`]: true, [`rituels.${d}.debut`]: Date.now() });
    sheet = { t: 'rituel', k: d };
  }
  render();
}
function rituelStep(k) {
  const r = rituelOf(k);
  if (!r.montant) return 0;
  if (!r.epargne) return 1;
  if (!r.prelev) return 2;
  if (!r.poche) return 3;
  return 4;
}
// Destination du virement du rituel : le coussin tant qu'il n'est pas constitué, puis au choix.
const ritDest = () => sheet?.dest || F.reglages.destVirement || (((F.escalier || {}).m3 || {}).ok ? 'placement' : 'precaution');
async function rituelDo(k, step, val = true) {
  const up = {};
  const avantI = step === 'epargne' && val === 'avant';
  if (avantI) val = true;
  if (step === 'epargne' && val === true) {
    const v = sheet?.vir != null ? parseEuro(sheet.vir) : F.reglages.virement;
    if (v == null) { flash('Montant invalide'); return; }
    if (v !== F.reglages.virement) up['reglages.virement'] = v;
    if (sheet?.dest) up['reglages.destVirement'] = sheet.dest;
    if (v && ritDest() === 'placement') {
      await addDoc(col('operations'), { sens: 'sortie', montant: v, categorie: 'placement', date: avantI ? k : today(), note: 'Placement du jour de paie', auteur: user.uid, creeLe: Date.now(), via: 'rituel', ...(avantI ? { dejaDansSolde: true } : {}) });
    } else if (v) {
      await addDoc(col('operations'), { sens: 'epargne', montant: v, categorie: 'epargne', date: avantI ? k : today(), note: 'Virement du jour de paie', auteur: user.uid, creeLe: Date.now(), via: 'rituel', ...(avantI ? { dejaDansSolde: true } : {}) });
      up.epargne = increment(v);
    }
  }
  if (step === 'poche' && val === true) {
    const next = B.cycleOf(k, F.reglages.jourPaie, F.reglages.cycle).next;
    for (const p of B.pending(RECS.filter(r => r.categorie === 'enfants' && r.sens === 'sortie' && /poche/i.test(r.libelle || '')), OPS, k, next, B.depuisOf(F))) await confirmOcc(p.r.id, p.d);
  }
  up[`rituels.${k}.${step}`] = val;
  if (step === 'poche') up[`rituels.${k}.fait`] = Date.now();
  await updateDoc(fRef(), up);
  if (step === 'poche') usage('rituels');
  render();
}
const rituelSerie = () => {
  const ks = Object.keys(F.rituels || {}).filter(k => F.rituels[k].fait).sort().reverse();
  let n = 0, cur = curCycle().start;
  for (const k of ks) { if (k > cur) continue; if (k === cur || B.diffDays(k, cur) <= 40) { n++; cur = B.cycleOf(B.addDays(k, -1), F.reglages.jourPaie, F.reglages.cycle).start; } else break; }
  return n;
};



/* ---------- diagnostic : répartition du budget et objectif d'épargne ---------- */
const envDe = k => envMap()[k] || (B.CATS[k] || B.CATS.divers).env;
function diagAdd(t, env, m, quot) {
  if (env === 'avenir') t.engage += m;
  else if (env === 'plaisir') t[quot ? 'quotPlaisir' : 'prelPlaisir'] += m;
  else t[quot ? 'quotEss' : 'prelEss'] += m;
}
function obDiagIn() {
  const t = { rev: obNums().rev, prelEss: 0, prelPlaisir: 0, engage: 0, quotEss: 0, quotPlaisir: 0 };
  for (const c of CHARGES) { if (c.kid && !ob.kids) continue; const v = ob.ch[c.k]; if (!v.on) continue; diagAdd(t, (B.CATS[c.cat] || B.CATS.divers).env, c.k === 'poche' && KIDS?.length ? pocheMois() : parseEuro(v.m) || 0); }
  for (const x of ob.extra) diagAdd(t, (B.CATS[x.cat] || B.CATS.divers).env, parseEuro(x.m) || 0);
  for (const k of VIECATS) diagAdd(t, B.CATS[k].env, parseEuro(ob.vc?.[k]) || 0, true);
  return t;
}
function diagIn() {
  const t = { rev: B.revenusMensuels(RECS), prelEss: 0, prelPlaisir: 0, engage: 0, quotEss: 0, quotPlaisir: 0 };
  for (const r of RECS) if (r.sens === 'sortie' && r.actif !== false) diagAdd(t, envDe(r.categorie), B.mensuel(r));
  for (const [k, m] of Object.entries(F.reglages.budgetsCat || {})) diagAdd(t, envDe(k), m || 0, true);
  return t;
}
const CONSTAT = {
  essentiel: p => p <= 50 ? 'dans le repère' : p <= 60 ? 'un peu au-dessus du repère' : 'lourd : c\'est là que se joue votre marge',
  plaisir: p => p <= 30 ? 'dans le repère' : 'au-dessus du repère : c\'est le poste le plus facile à ajuster'
};
function diagHTML(d, sel, act) {
  const seg = [['Essentiel', d.ess, B.ENV.essentiel.color, d.pct.essentiel, `prélèvements et quotidien · ${CONSTAT.essentiel(d.pct.essentiel)}`],
    ['Plaisir', d.pl, B.ENV.plaisir.color, d.pct.plaisir, `abonnements, sorties, loisirs · ${CONSTAT.plaisir(d.pct.plaisir)}`],
    ['Avenir déjà engagé', d.engage, B.ENV.avenir.color, d.pct.avenir, 'crédits d\'investissement, épargne des enfants'],
    [d.reste >= 0 ? 'Pas encore affecté' : 'Manque chaque mois', Math.abs(d.reste), d.reste >= 0 ? 'var(--line)' : 'var(--red)', Math.abs(d.pct.reste), d.reste >= 0 ? 'ce que vous pouvez épargner' : 'vos dépenses dépassent vos revenus']];
  const etat = p => !p.vir && d.engage ? `Ce qui part déjà chaque mois (${eu(d.engage, true)}) couvre cet objectif. Votre épargne de précaution, elle, ne se remplit qu'avec un virement.` : p.etat === 'ok' ? `Tenable : il vous reste ${eu(p.marge, true)} de marge par mois.` : p.etat === 'effort' ? `Il faut trouver ${eu(p.manque, true)} par mois, par exemple sur le Plaisir (${eu(d.pl, true)} aujourd'hui).` : `Hors de portée aujourd'hui : il manquerait ${eu(p.manque, true)} par mois.`;
  return `<div class="card diag"><h3>Où va votre argent</h3><p class="soft small">Sur ${eu(d.rev, true)} de revenus par mois.</p>
<div class="rbar">${seg.filter(x => x[1] > 0).map(x => `<i style="flex:${x[1]};background:${x[2]}"></i>`).join('')}</div>
<dl class="calc">${seg.map(([l, v, c, pc, h]) => `<div><dt><span class="dot" style="background:${c}"></span>${l}<small>${h}</small></dt><dd>${money(v, '', true)}<small class="moy">${pc} %</small></dd></div>`).join('')}</dl>
<p class="soft small">Repère courant : 50 % d'essentiel, 30 % de plaisir, 20 % pour l'avenir. Ce n'est pas une norme, juste un point de comparaison.</p>
${d.reste < 0 ? `<p class="warn">Avant toute épargne, il faut retrouver ${eu(-d.reste, true)} par mois. Commencez par le Plaisir, puis par ce qui se renégocie : assurances, énergie, box et forfait mobile.</p>` : ''}</div>
<h3 class="dh">Choisissez votre objectif</h3><p class="soft small">La part de vos revenus que vous consacrez à l'avenir chaque mois${d.engage ? `, en comptant les ${eu(d.engage, true)} qui y partent déjà` : ''}.</p>
${d.profils.map(p => `<button class="prof ${p.etat}" data-act="${act}" data-v="${p.id}" aria-pressed="${sel === p.id}"><span class="ph"><b>${p.l}</b>${p.id === d.reco ? '<em class="tag">conseillé</em>' : ''}<small>${p.pct} % de vos revenus pour l'avenir</small></span><span class="pv"><b>${eu(p.vir, true)}</b><small>de virement par mois</small></span><span class="pe">${etat(p)}${p.vir ? ` Soit ${eu(p.an, true)} de côté en un an.` : ''}</span></button>`).join('')}
<p class="soft small">« Conseillé » : le plus haut objectif tenable avec vos chiffres actuels. Votre épargne de précaution passe avant tout placement.</p>`;
}

/* ---------- réajustement des budgets en début de mois ---------- */
function ajustCard() {
  const mc = moisComplets(3); if (!mc.length) return '';
  const m = mc[0]; if ((F.ajust || {})[m.start]) return '';
  const lst = B.ajustements(OPS, F.reglages.budgetsCat || {}, mc, VIECATS);
  if (!lst.length) return '';
  return `<section class="card recal"><div class="say">${MASCOT('clin-doeil', 'hm', 'point')}<p>Bilan de ${nomMois(m.start)} : ${lst.length > 1 ? `${lst.length} budgets` : 'un budget'} à revoir ?</p></div>
<dl class="calc">${lst.map(a => { const c = B.CATS[a.k] || B.CATS.divers; return `<div><dt>${c.ic} ${VIELBL[a.k] || c.label}<small>${eu(a.dep, true)} dépensés pour ${a.bud ? `${eu(a.bud, true)} prévus` : 'aucun budget prévu'}${a.n > 1 ? ` · moyenne ${eu(a.moy, true)} sur ${a.n} mois` : ''}</small></dt><dd><b>${eu(a.prop, true)}</b><small class="moy">proposé</small></dd></div>`; }).join('')}</dl>
<p class="soft small">Ajuster, c'est caler vos budgets sur ce que vous dépensez vraiment. Garder un budget dépassé, c'est viser moins le mois prochain.</p>
<div class="row"><button class="btn gr sm" data-act="ajustok" data-m="${m.start}">Ajuster</button><button class="btn ghost sm" data-act="ajustnon" data-m="${m.start}">Garder mes budgets</button></div></section>`;
}

/* ---------- bilan santé ---------- */
const LOGEMENTS = [['locataire', 'Locataire'], ['credit', 'Propriétaire avec crédit'], ['proprio', 'Propriétaire sans crédit'], ['gratuit', 'Logé gratuitement']];
const nb = v => String(v).replace('.', ',');
function santeData() {
  const rev = B.revenusMensuels(RECS), lg = F.reglages.logement;
  const sorties = RECS.filter(r => r.sens === 'sortie' && r.actif !== false);
  const estLog = r => r.categorie === 'logement' && !/copro|charge|syndic/i.test(r.libelle || '');
  const estCredit = r => ['remboursement', 'immolocatif'].includes(r.categorie) || (r.categorie === 'assurances' && /cr[ée]dit|emprunt|pr[êe]t/i.test(r.libelle || '')) || (estLog(r) && lg === 'credit');
  const lgQ = sorties.some(estLog) && !lg;
  const credits = lgQ ? null : sorties.filter(estCredit).reduce((x, r) => x + B.mensuel(r), 0);
  const envDe = k => envMap()[k] || (B.CATS[k] || {}).env;
  const mc = moisComplets(3);
  const essReel = mc.length ? Math.round(mc.reduce((x, m) => x + m.dep.essentiel, 0) / mc.length) : null;
  const essPrevu = sorties.filter(r => envDe(r.categorie) === 'essentiel').reduce((x, r) => x + B.mensuel(r), 0) + Object.entries(F.reglages.budgetsCat || {}).filter(([k]) => envDe(k) === 'essentiel').reduce((x, [, v]) => x + v, 0);
  const epM = (F.reglages.virement || 0) + sorties.filter(r => ['epenfants', 'placement'].includes(r.categorie)).reduce((x, r) => x + B.mensuel(r), 0);
  const dec = cyclesPasses(3).filter(c => (F.neg || {})[c.start]).length;
  return { lgQ, mesure: essReel != null, nMois: mc.length, x: B.sante({ rev, credits, essentiel: essReel ?? essPrevu, epargne: epM, coussin: epargne(), besoin: besoin(), moisCoussin: F.reglages.moisCoussin || 3, decouvert: dec }) };
}
const SANTE = {
  coussin: { t: 'Épargne de précaution', v: v => `${nb(v)} mois de dépenses essentielles, pour un objectif de ${F.reglages.moisCoussin || 3}`, vide: 'Renseignez vos revenus et vos prélèvements pour la calculer.',
    calc: 'Votre épargne de précaution ÷ vos dépenses essentielles d\'un mois.',
    vert: 'Votre filet de sécurité est en place. Ce que vous mettez de côté en plus peut servir des projets ou des placements de plus long terme.',
    orange: 'C\'est un bon début. Continuez à la remplir avant d\'investir : c\'est elle qui vous évite le découvert ou un crédit en cas d\'imprévu.',
    rouge: 'C\'est la priorité : aujourd\'hui, une panne ou une facture imprévue passerait par le découvert. Mettez de côté à chaque paie, même un petit montant.' },
  endettement: { t: 'Taux d\'endettement', v: v => `${nb(v)} % de vos revenus`, vide: 'Indiquez votre situation de logement plus bas pour le calculer.',
    calc: 'Vos mensualités de crédit (immobilier, consommation, investissement locatif, assurance emprunteur) ÷ vos revenus.',
    vert: 'Vos crédits pèsent peu sur votre budget : vous gardez de la marge.',
    orange: 'Vous approchez de 35 %, le plafond que les banques appliquent en général depuis 2022. Évitez d\'ajouter un crédit.',
    rouge: 'Au-delà de 35 %, un nouveau crédit est en général refusé. N\'en ajoutez pas, et remboursez d\'abord les plus chers, comme les crédits à la consommation.' },
  essentiel: { t: 'Dépenses essentielles', v: v => `${nb(v)} % de vos revenus, pour un repère de 50 %`, vide: 'Renseignez vos revenus pour la calculer.',
    calc: '', vert: 'Vos dépenses indispensables laissent de la place pour le plaisir et l\'épargne.',
    orange: 'Les essentiels prennent beaucoup de place. Commencez par ce qui se renégocie : assurances, énergie, box et forfait mobile.',
    rouge: 'Les essentiels avalent la plus grande partie de vos revenus. Renégociez d\'abord assurances, énergie, box et forfait mobile, puis regardez les courses.' },
  epargne: { t: 'Taux d\'épargne', v: v => `${nb(v)} % de vos revenus, pour un repère de 20 %`, vide: 'Renseignez vos revenus pour le calculer.',
    calc: 'Votre virement d\'épargne à chaque paie, plus l\'épargne des enfants et vos placements programmés, ÷ vos revenus.',
    vert: 'Vous vous payez en premier : c\'est l\'habitude qui compte le plus.',
    orange: 'Un bon rythme pour démarrer. Augmenter votre virement d\'un point à chaque hausse de salaire ne se sent presque pas.',
    rouge: 'Programmez un virement le jour de la paie, même petit. Ce qui reste sur le compte courant finit en général par être dépensé.' },
  decouvert: { t: 'Risque de découvert', v: v => v ? `Chiffre du jour passé sous zéro sur ${v} des 3 derniers cycles` : 'Chiffre du jour jamais passé sous zéro sur les 3 derniers cycles', vide: '',
    calc: 'Un cycle va d\'une paie à la suivante.',
    vert: 'Votre compte reste au-dessus de zéro.',
    orange: 'Une fois dans le rouge. Les agios et commissions coûtent cher : quand le chiffre du jour passe sous zéro, décalez une dépense Plaisir.',
    rouge: 'Le rouge revient. Avant d\'épargner plus, visez un cycle complet sans passer sous zéro, en baissant un temps l\'enveloppe Plaisir.' }
};
function santeCard() {
  const { x } = santeData(), c = n => x.filter(i => i.niv === n).length;
  if (!x.some(i => i.niv)) return '';
  const r = c('rouge'), o = c('orange');
  return `<button class="card stepc santec" data-act="sante"><span class="feux">${x.map(i => `<i class="${i.niv || 'gris'}"></i>`).join('')}</span><span><small>Ma santé financière</small><b>${r ? `${r} point${r > 1 ? 's' : ''} à surveiller` : o ? `${o} point${o > 1 ? 's' : ''} à améliorer` : 'Tout est au vert'}</b></span>${I.chev}</button>`;
}
function santeSheet() {
  const d = santeData(), lg = F.reglages.logement;
  SANTE.essentiel.calc = d.mesure ? `Moyenne de vos dépenses Essentiel sur ${d.nMois > 1 ? `vos ${d.nMois} derniers mois` : 'le dernier mois'}, prélèvements compris, ÷ vos revenus.` : 'Vos prélèvements essentiels et vos budgets du quotidien ÷ vos revenus. Après un mois complet, l\'appli prendra vos dépenses réelles.';
  return simpleSheet('Ma santé financière', `<p class="soft">Cinq repères pour savoir où vous en êtes. Ce sont des repères courants, pas des règles absolues.</p>
${d.x.map(i => { const T = SANTE[i.id]; return `<div class="sante ${i.niv || 'gris'}"><span class="feu"></span><div><b>${T.t}</b><small>${i.v == null ? T.vide : T.v(i.v)}</small>${i.niv ? `<p>${T[i.niv]}</p>` : ''}<small class="soft">${T.calc}</small></div></div>`; }).join('')}
<h4>Votre logement</h4><p class="soft small">Pour savoir si votre loyer ou votre mensualité compte comme un crédit.</p>
<div class="pills">${LOGEMENTS.map(([k, l]) => `<button class="pill" data-act="logset" data-v="${k}" aria-pressed="${lg === k}">${l}</button>`).join('')}</div>
<p class="soft small">Ces repères parlent de votre budget, jamais d'un produit. Pour choisir un placement adapté à votre situation, adressez-vous à un conseiller en investissements financiers (CIF) enregistré à l'Orias.</p>`);
}

/* ---------- bilans ---------- */
function bilan(start, next, src = OPS) {
  const ops = src.filter(o => o.date >= start && o.date < next);
  const dep = B.depenses(ops, start, next, envMap());
  const ent = ops.filter(o => o.sens === 'entree' && o.categorie !== 'ajustement').reduce((s, o) => s + o.montant, 0);
  const ep = ops.filter(o => o.sens === 'epargne').reduce((s, o) => s + o.montant, 0);
  return { start, next, dep, ent, ep, n: ops.length };
}
function cyclesPasses(n = 6) {
  const out = []; let c = curCycle();
  const debut = B.key(new Date(F.creeLe || Date.now()));
  for (let i = 0; i < n; i++) { out.push(bilan(c.start, c.next)); if (c.start <= debut) break; c = B.cycleOf(B.addDays(c.start, -1), F.reglages.jourPaie, F.reglages.cycle); }
  return out;
}
// Mois civils, du mois en cours au mois de l'inscription.
function moisPasses(n = 6) {
  const out = [], d = debutSuivi(); let st = B.debutMois(today());
  for (let i = 0; i < n; i++) { out.push(bilan(st, B.moisSuivant(st), opsM())); if (st <= d) break; st = B.moisPrecedent(st); }
  return out;
}
// Mois complets depuis l'inscription, du plus récent au plus ancien.
const moisComplets = (n = 6) => moisPasses(n + 1).slice(1).filter(m => m.start >= debutSuivi());
const ritDuMois = m => Object.keys(F.rituels || {}).filter(k => F.rituels[k].fait).find(k => { const d = B.dateSuivi({ via: 'rituel', date: k }); return d >= m.start && d < m.next; });


/* ---------- visite guidée ---------- */
const GUIDE = [
  { e: 'clin-doeil', p: 'point', t: 'Le principe', b: `<p>L'appli tient une <b>copie de votre compte courant</b>. Elle part du solde que vous avez indiqué, retire chaque dépense et ajoute chaque rentrée.</p><p>Elle en tire un seul chiffre : <b>ce que vous pouvez dépenser par jour</b> jusqu'à votre prochaine paie, courses comprises.</p><div class="formula"><span>(</span> solde estimé <span>−</span> ce qui doit encore être prélevé avant la paie <span>−</span> l'épargne pas encore virée <span>)</span><br><span>÷</span> jours restants jusqu'à la paie</div>` },
  { e: 'contente', p: 'rest', t: 'Ce qui se fait tout seul', b: `<p>Vos <b>prélèvements et virements automatiques</b> (loyer, crédits, assurances, abonnements, salaire) sont comptés à leur date, sans rien faire.</p><p>Ce que vous réglez vous-même, comme l'argent de poche, apparaît dans la carte <b>« À confirmer »</b> : un « C'est fait » quand c'est réglé.</p><p class="soft small">Ce choix se change ligne par ligne dans Réglages, « Prélèvements et virements automatiques ».</p>` },
  { e: 'ravie', p: 'coin', t: 'Vos trois gestes', b: `<ol class="steps"><li><b>Chaque jour</b> : notez vos dépenses avec le bouton +. Rien dépensé ? Dites-le en un geste.</li><li><b>À chaque paie</b> : faites le rituel. Vous virez votre épargne en premier et vous regardez ce qui va être prélevé.</li><li><b>Le dimanche</b> : vérifiez que le solde de l'appli est le même que celui de votre banque, et corrigez sinon.</li></ol>` },
  { e: 'fiere', p: 'wave', t: 'Pour progresser', b: `<p><b>Les enveloppes</b> montrent où part votre argent (Essentiel, Plaisir, Avenir) par rapport à ce que vous aviez prévu.</p><p><b>L'escalier</b> vous dit toujours quelle est la prochaine marche, du premier mois sans découvert à l'épargne qui travaille.</p><p><b>Les pépites</b> récompensent vos bonnes habitudes. Une pépite gagnée reste gagnée.</p>` }
];
function guideSheet() {
  const i = sheet.i || 0, g = GUIDE[i], last = i === GUIDE.length - 1;
  return `<div class="sheet guide"><header><small class="soft">${i + 1} sur ${GUIDE.length}</small><button class="iconbtn" data-act="guideend" aria-label="Fermer">✕</button></header>
<div class="gh">${MASCOT(g.e, 'xl', g.p, 'wide')}<h3>${g.t}</h3></div>${g.b}
<div class="dots">${GUIDE.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div>
<div class="row">${i ? '<button class="btn ghost" data-act="guideprev">Retour</button>' : ''}<button class="btn ${last ? 'gr' : ''}" data-act="${last ? 'guideend' : 'guidenext'}">${last ? 'C\'est compris' : 'Suivant'}</button></div></div>`;
}
function maybeGuide() { if (!sheet && unlocked && F && ls.get('pb-guide', '') !== '1') sheet = { t: 'guide', i: 0 }; }

/* ---------- toast ---------- */
function flash(msg, small = '', undo = null) {
  toast = { msg, small, undo }; clearTimeout(toastT);
  toastT = setTimeout(() => { toast = null; render(); }, undo ? 5000 : 2600);
  render();
}

/* ---------- vues ---------- */
const WM = `<span class="wm"><small>c'est</small>Pépite<em>Budget</em></span>`;
const I = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/></svg>',
  list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1" fill="currentColor"/><circle cx="3.5" cy="12" r="1" fill="currentColor"/><circle cx="3.5" cy="18" r="1" fill="currentColor"/></svg>',
  stairs: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20h5v-5h5v-5h5V5h3"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeoff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7c1.7 0 3.2-.4 4.5-1.1"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  del: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 5H9l-6 7 6 7h12z"/><path d="M13 9l6 6M19 9l-6 6"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>'
};

function topbar() {
  return `<header class="topbar"><div class="brand">${MASCOT('contente', 'logo', 'rest', 'tight')}${WM}</div>
<button class="iconbtn" data-act="discret" aria-label="${discret ? 'Afficher les montants' : 'Masquer les montants'}" aria-pressed="${discret}">${discret ? I.eyeoff : I.eye}</button></header>`;
}
function tabbar() {
  const t = (v, ic, l) => `<button data-act="go" data-v="${v}" aria-current="${view === v || (v === 'escalier' && view === 'pepites') ? 'page' : 'false'}">${ic}<span>${l}</span></button>`;
  return `<nav class="tabbar"><div>${t('home', I.home, 'Accueil')}${t('hist', I.list, 'Historique')}<button class="fab" data-act="add" aria-label="Ajouter une dépense">${I.plus}</button>${t('escalier', I.stairs, 'Escalier')}${t('reglages', I.gear, 'Réglages')}</div></nav>`;
}
const catLbl = o => o.categorie === 'ajustement' ? B.CAT_AJUST : o.sens === 'epargne' ? B.CAT_EPARGNE : o.sens === 'entree' ? (B.CATS_IN[o.categorie] || B.CATS_IN.autre) : (B.CATS[o.categorie] || B.CATS.divers);
function opRow(o) {
  const c = catLbl(o), sign = o.sens === 'entree' ? '+' : '−';
  return `<button class="op" data-act="editop" data-id="${o.id}"><span class="cic">${c.ic}</span><span class="opt"><b>${esc(o.note && o.recurrenceId ? o.note : c.label)}</b><small>${o.note && !o.recurrenceId ? esc(o.note) : dShort(o.date)}${o.via === 'auto' ? ' · automatique' : o.recurrenceId ? ' · régulier' : ''}</small></span><span class="opm ${o.sens === 'entree' ? 'g' : ''}">${sign}${money(o.montant)}</span></button>`;
}

function heroState(c) {
  const t = targets(), m = curMois(), dep = B.depenses(opsM(), m.start, m.next, envMap());
  const last = OPS.find(o => !o.recurrenceId && o.via !== 'rituel');
  const z = (F.jours0 || []).slice().sort().at(-1), lastD = [last?.date, z].filter(Boolean).sort().at(-1);
  const sansSaisie = lastD ? B.diffDays(lastD, today()) : B.diffDays(B.key(new Date(F.creeLe)), today());
  const paie = paieRec(), paiePend = paie && !isAuto(paie) && B.pending([paie], OPS, c.start, c.next, B.depuisOf(F)).find(p => p.d <= today());
  const over = ['plaisir', 'essentiel'].find(e => t[e] > 0 && dep[e] > t[e]);
  const near = ['plaisir', 'essentiel'].find(e => t[e] > 0 && dep[e] >= t[e] * 0.8);
  const fin = 'd\'ici la fin du mois';
  if (paiePend) return { e: 'ravie', p: 'coin', paie: paiePend, txt: `C'est le jour de paie ! Dès que votre salaire de ${eu(paie.montant)} est arrivé, confirmez-le pour lancer votre rituel et recalculer votre chiffre du jour.` };
  if (c.parJour < 0) return { e: 'inquiete', p: 'bite', txt: `Attention : il manque ${eu(-c.dispo, true)} pour finir le cycle. Regardons vos dépenses Plaisir.` };
  if (over) return { e: 'colere', txt: `${B.ENV[over].label} dépasse de ${eu(dep[over] - t[over], true)} en ${nomMois(m.start)}. Ça arrive : on ralentit ${fin} ?` };
  if (sansSaisie >= 3) return { e: 'endormie', txt: `Pas de dépense notée depuis ${sansSaisie} jours. Un petit rattrapage ?` };
  if (near) return { e: 'inquiete', txt: `${B.ENV[near].label} est utilisée à ${Math.round(dep[near] / t[near] * 100)} %. Il reste ${eu(t[near] - dep[near], true)} ${fin}.` };
  const s = B.serieActuelle(OPS, today(), F.jours0 || []);
  if (s >= 3) return { e: 'fiere', p: 'rest', txt: `${s} jours d'affilée à noter vos dépenses. Continuez !` };
  return { e: 'contente', p: ls.get('pb-wave', '') === today() ? 'rest' : 'wave', txt: 'Vous êtes dans les clous.' };
}

// Paie arrivée avant l'inscription : on propose quand même le rituel du cycle en cours.
function ritCard(c) {
  const r = rituelOf(c.start);
  const paie = paieRec();
  if (r.fait || !paie) return '';
  const avant = c.start < B.depuisOf(F);
  const recue = OPS.some(o => o.recurrenceId === paie.id && o.occ >= c.start);
  if (!avant && !recue) return '';
  return `<section class="card recal"><div class="say">${MASCOT('ravie', 'hm', 'coin')}<p>${avant ? `Votre paie du ${dShort(c.start)} est arrivée avant votre inscription. Faites votre premier rituel maintenant : deux minutes pour vous payer en premier.` : `Votre paie du ${dShort(c.start)} est arrivée. C'est le moment du rituel : deux minutes pour vous payer en premier.`}</p></div><div class="row"><button class="btn gold full" data-act="ritstart" data-k="${c.start}">Faire mon rituel</button></div></section>`;
}
// Jours sans saisie : on propose de les déclarer « sans dépense » pour garder la série.
function zeroCard() {
  const notes = new Set(OPS.filter(o => !o.recurrenceId && o.categorie !== 'ajustement' && o.sens !== 'epargne').map(o => o.date).concat(F.jours0 || []));
  const debut = B.key(new Date(F.creeLe || Date.now()));
  const j = [B.addDays(today(), -1), today()].filter(d => d >= debut && !notes.has(d));
  if (!j.length) return '';
  const lbl = d => d === today() ? 'aujourd\'hui' : 'hier';
  return `<section class="card zero"><p><b>Rien dépensé ${j.map(lbl).join(' ni ')} ?</b> Dites-le en un geste : votre série de jours continue.</p><div class="row">${j.map(d => `<button class="btn ghost sm" data-act="zero" data-d="${d}">Rien ${lbl(d)}</button>`).join('')}</div></section>`;
}
const ENVD = { essentiel: 'logement, courses, transport, santé, enfants', plaisir: 'sorties, loisirs, shopping, abonnements', avenir: 'votre épargne, celle des enfants, crédits' };
function homeView() {
  const c = calc(), st = heroState(c);
  if (st.p === 'wave') ls.set('pb-wave', today());
  const t = targets(), m = curMois(), dep = B.depenses(opsM(), m.start, m.next, envMap());
  const due = B.pending(RECS.filter(r => !isAuto(r)), OPS, B.prevStart(today(), F), c.next, B.depuisOf(F)).filter(p => p.d <= today() && !(st.paie && p.r.id === st.paie.r.id && p.d === st.paie.d));
  const M = marches(), mc = marcheCourante(M), next = mc && mc.actions.find(a => !a.done);
  const needRecal = B.diffDays(F.recaleLe || today(), today()) >= 7 || (new Date().getDay() === 0 && F.recaleLe !== today());
  const bar = e => { const pct = t[e] ? Math.min(100, Math.round(dep[e] / t[e] * 100)) : 0, ov = t[e] && dep[e] > t[e]; return `<button class="env" data-act="envdet" data-e="${e}"><div class="envh"><b>${B.ENV[e].label} <small class="envd">${ENVD[e]}</small></b><span>${money(dep[e], '', true)} <small>/ ${eu(t[e], true)}</small></span></div><div class="gauge${ov ? ' over' : ''}" style="--c:${B.ENV[e].color}"><i style="width:${pct}%"></i></div></button>`; };
  return `${topbar()}<main class="view">
<section class="hero${c.parJour < 0 && !st.paie ? ' neg' : ''}"><div class="say">${MASCOT(st.e, 'hm', st.p)}<p>${st.txt}</p></div>
${st.paie ? `<div class="row"><button class="btn gold full big" data-act="occok" data-r="${st.paie.r.id}" data-d="${st.paie.d}">Ma paie est arrivée</button></div>` : `<button class="cdjb" data-act="calc" aria-expanded="${showCalc}"><span class="lbl">Vous pouvez dépenser</span><strong>${money(Math.max(c.parJour, 0), 'cdj', true)}</strong><span class="lbl">par jour jusqu'au ${dLong(c.next).replace(/^\w+ /, '')}</span></button>
${c.parJour < 0 ? `<p class="warn">Il manque ${money(-c.dispo, '', true)} pour finir le cycle.</p>` : ''}`}
${showCalc && !st.paie ? `<dl class="calc"><div><dt>Solde estimé du compte courant</dt><dd>${money(c.solde)}</dd></div>${c.entrees ? `<div><dt>Rentrées attendues d'ici la paie<small>second salaire, loyers perçus, allocations…</small></dt><dd class="g">+${money(c.entrees)}</dd></div>` : ''}<div><dt>Prélèvements à venir d'ici la paie</dt><dd>${c.aVenir ? '−' : ''}${money(c.aVenir)}</dd></div><div><dt>Épargne prévue pas encore virée${!c.epargneAFaire && c.start < B.depuisOf(F) ? '<small>comptée à partir de votre prochaine paie</small>' : ''}</dt><dd>${c.epargneAFaire ? '−' : ''}${money(c.epargneAFaire)}</dd></div><div><dt>Reste pour vivre</dt><dd><b>${money(c.dispo)}</b></dd></div><div><dt>Jours jusqu'à la veille de la paie</dt><dd>${c.jours}</dd></div></dl>` : ''}
</section>
${installCard()}
${needRecal ? `<section class="card recal"><h3>Petit point du solde</h3><p>Votre compte courant affiche-t-il bien ${money(c.solde)} ?</p><div class="row"><button class="btn gr sm" data-act="recalok">Oui</button><button class="btn ghost sm" data-act="recal">Non, corriger</button></div></section>` : ''}
${due.length ? `<section class="card"><h3>À confirmer</h3><p class="soft small">Ces opérations se valident à la main : touchez « C'est fait » une fois réglées.</p>${due.slice(0, 6).map(p => `<div class="due"><span class="cic">${(p.r.sens === 'entree' ? B.CATS_IN[p.r.categorie] : B.CATS[p.r.categorie] || B.CATS.divers)?.ic || '•'}</span><span class="opt"><b>${esc(p.r.libelle)}</b><small>${dShort(p.d)} · <button class="link" data-act="occedit" data-r="${p.r.id}" data-d="${p.d}">modifier</button></small></span><span class="opm ${p.r.sens === 'entree' ? 'g' : ''}">${p.r.sens === 'entree' ? '+' : '−'}${money(p.r.montant)}</span><button class="btn ${p.r.estPaie ? 'gold' : 'gr'} sm" data-act="occok" data-r="${p.r.id}" data-d="${p.d}">${p.r.estPaie ? 'Ma paie est arrivée' : 'C\'est fait'}</button></div>`).join('')}${due.length > 6 ? `<p class="soft small">Et ${due.length - 6} autre${due.length - 6 > 1 ? 's' : ''}.</p>` : ''}</section>` : ''}
${ritCard(c)}${zeroCard()}${ajustCard()}
<section class="card"><h3>Mes enveloppes de ${nomMois(m.start)}</h3>${['essentiel', 'plaisir', 'avenir'].map(bar).join('')}<p class="soft small">Touchez une enveloppe pour voir son détail.</p></section>
${santeCard()}
${mc ? `<button class="card stepc" data-act="go" data-v="escalier"><span class="num">${mc.n}</span><span><small>Marche ${mc.n} · ${mc.titre}</small><b>${next ? next.t : 'Marche franchie !'}</b></span>${I.chev}</button>` : ''}
<button class="link howto" data-act="guidego">Comment ça marche ?</button>
<section class="card"><h3>Dernières opérations</h3>${OPS.length ? OPS.slice(0, 5).map(opRow).join('') + `<button class="link" data-act="go" data-v="hist">Tout l'historique</button>` : `<p class="soft">Rien pour l'instant. Touchez le bouton + pour noter votre première dépense.</p>`}</section>
</main>${tabbar()}`;
}

function histView() {
  const tabs = `<div class="tabs2"><button data-act="htab" data-v="ops" aria-pressed="${histTab === 'ops'}">Opérations</button><button data-act="htab" data-v="bilans" aria-pressed="${histTab === 'bilans'}">Bilans</button></div>`;
  if (histTab === 'bilans') {
    const t = targets();
    const moy = moyennes();
    const moyCard = moy ? `<section class="card"><h3>En moyenne par mois</h3><p class="soft small">Sur ${moy._n > 1 ? `vos ${moy._n} derniers mois complets` : 'votre dernier mois complet'}, prélèvements compris.</p><dl class="calc">${Object.entries(moy).filter(([k]) => k !== '_n').sort((a, b) => b[1] - a[1]).map(([k, v]) => { const c = B.CATS[k] || B.CATS.divers, bud = (F.reglages.budgetsCat || {})[k]; return `<div><dt>${c.ic} ${c.label}</dt><dd>${money(v, '', true)}${bud ? `<small class="soft"> / ${eu(bud, true)} prévus</small>` : ''}</dd></div>`; }).join('')}</dl></section>` : '<section class="card"><h3>En moyenne par mois</h3><p class="soft">Disponible après votre premier mois complet, du 1er au dernier jour.</p></section>';
    return `${topbar()}<main class="view"><h2>Historique</h2>${tabs}${moyCard}${moisPasses().map((b, i) => `<section class="card"><h3>${i === 0 ? `${cap(nomMois(b.start))} (en cours)` : cap(nomMois(b.start, true))}</h3>
<dl class="calc"><div><dt>Rentrées</dt><dd class="g">+${money(b.ent)}</dd></div>${['essentiel', 'plaisir'].map(e => `<div><dt>${B.ENV[e].label}</dt><dd>${money(b.dep[e])} <small class="soft">/ ${eu(t[e], true)}</small></dd></div>`).join('')}<div><dt>Mis de côté</dt><dd class="g">${money(b.ep)}</dd></div><div><dt>Rituel du jour de paie</dt><dd>${ritDuMois(b) ? `fait le ${dShort(ritDuMois(b))}` : i === 0 ? 'pas encore' : 'non fait'}</dd></div></dl></section>`).join('')}<p class="soft small">Une paie reçue à partir du 20 compte pour le mois suivant : c'est elle qui le finance.</p></main>${tabbar()}`;
  }
  const q = filt.q.trim().toLowerCase();
  const list = OPS.filter(o => (filt.env === 'tout' || (filt.env === 'entree' ? o.sens === 'entree' : B.envOf(o, envMap()) === filt.env)) && (!q || (o.note || '').toLowerCase().includes(q) || catLbl(o).label.toLowerCase().includes(q)));
  const byDay = {};
  list.slice(0, 400).forEach(o => (byDay[o.date] = byDay[o.date] || []).push(o));
  const pills = [['tout', 'Tout'], ['essentiel', 'Essentiel'], ['plaisir', 'Plaisir'], ['avenir', 'Avenir'], ['entree', 'Rentrées']].map(([k, l]) => `<button class="pill" data-act="fenv" data-v="${k}" aria-pressed="${filt.env === k}">${l}</button>`).join('');
  return `${topbar()}<main class="view"><h2>Historique</h2>${tabs}
<input class="search" type="search" placeholder="Rechercher une note ou une catégorie" data-f="q" value="${esc(filt.q)}"><div class="pills">${pills}</div>
${Object.keys(byDay).length ? Object.entries(byDay).map(([d, ops]) => { const tot = ops.reduce((s, o) => s + (o.sens === 'entree' ? o.montant : -o.montant), 0); return `<section class="day"><header><b>${dLong(d)}</b><span>${tot >= 0 ? '+' : '−'}${money(Math.abs(tot))}</span></header>${ops.map(opRow).join('')}</section>`; }).join('') : '<p class="soft nothing">Aucune opération.</p>'}
</main>${tabbar()}`;
}

function escalierView() {
  const M = marches(), mc = marcheCourante(M), bm = besoin(), ep = epargne();
  const fut = [[4, 'Les dettes chères'], [5, 'Les projets'], [6, 'Faire travailler son épargne']];
  return `${topbar()}<main class="view"><h2>L'escalier Pépite</h2><p class="soft">Six marches, de la fin du mois tendue à l'épargne qui travaille. Une à la fois.</p>
${pepCard()}<section class="card epcard"><div><small>Épargne disponible déclarée</small><b>${money(ep)}</b><small>${bm ? `soit ${(ep / bm).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} mois de dépenses essentielles` : ''}</small></div><button class="btn ghost sm" data-act="epedit">Mettre à jour</button></section>
<ol class="path">${M.map(m => { const cur = mc && m.n === mc.n, state = m.ok ? 'ok' : cur ? 'cur' : 'next'; const done = m.actions.filter(a => a.done).length;
    return `<li class="mar ${state}"><div class="marh"><span class="num">${m.ok ? I.check : m.n}</span><div><small>Marche ${m.n}</small><h3>${m.titre}</h3></div><span class="cnt">${done} / ${m.actions.length}</span></div>
${cur || m.ok ? `<p class="soft small">${m.but}${m.parEpargne ? ' <b class="g">Acquise grâce à votre épargne.</b>' : ''}</p>${m.obj ? `<div class="gauge" style="--c:var(--grow)"><i style="width:${Math.min(100, m.obj ? Math.round(ep / m.obj * 100) : 0)}%"></i></div><p class="small soft">${money(ep, '', true)} sur ${eu(m.obj, true)}</p>` : ''}
<ul class="acts">${m.actions.map(a => `<li class="${a.done ? 'done' : ''}">${a.done ? `<span class="tick">${I.check}</span>` : a.manual ? `<button class="tickb" data-act="action" data-m="${m.n}" data-a="${a.id}" data-k="${a.manual}" aria-label="Cocher">${''}</button>` : '<span class="tick empty"></span>'}<span>${a.t}${a.prog && !a.done ? ` <small class="soft">(${a.prog})</small>` : ''}${!a.done && a.manual && a.manual !== 'check' ? ` <button class="link" data-act="action" data-m="${m.n}" data-a="${a.id}" data-k="${a.manual}">${a.manual === 'fiche' ? 'Lire' : a.manual === 'mois' ? 'Choisir' : 'Ouvrir'}</button>` : ''}${!a.done && a.manual === 'check' ? ` <button class="link" data-act="action" data-m="${m.n}" data-a="${a.id}" data-k="check">C'est fait</button>` : ''}</span></li>`).join('')}</ul>` : `<p class="soft small">${m.but}</p>`}</li>`; }).join('')}
${fut.map(([n, t]) => `<li class="mar lock"><div class="marh"><span class="num">${n}</span><div><small>Marche ${n}</small><h3>${t}</h3></div><span class="cnt">${I.lock} Bientôt</span></div></li>`).join('')}</ol>
<button class="item" data-act="fiche">${MASCOT('clin-doeil', 'ic', 'point', 'tight')}<span><b>Où ranger une épargne de précaution</b><small>Fiche d'information générale</small></span>${I.chev}</button>
</main>${tabbar()}`;
}

function pepCard() {
  const have = F.pepites || {}, ids = Object.keys(have).sort((a, b) => have[b] < have[a] ? -1 : 1), n = ids.filter(id => PEP[id]).length;
  return `<button class="card pepcard" data-act="go" data-v="pepites"><div class="peprow">${ids.filter(id => PEP[id]).slice(0, 4).map(id => pepSVG(id)).join('') || mystPep()}</div><span><b>Mes pépites</b><small>${n} sur ${Object.keys(PEP).length}</small></span>${I.chev}</button>`;
}
function pepitesView() {
  const have = F.pepites || {}, n = Object.keys(have).filter(id => PEP[id]).length;
  return `${topbar()}<main class="view"><button class="backlink" data-act="go" data-v="escalier">‹ L'escalier</button><h2>Mes pépites</h2><p class="soft">${n} sur ${Object.keys(PEP).length}. Chaque pépite récompense une bonne habitude. Une pépite gagnée reste gagnée.</p>
${PEPS.map(([g, l]) => `<h4>${g}</h4><div class="pepgrid">${l.map(([id, , t, c]) => have[id] ? `<button class="pepc on" data-act="pepzoom" data-id="${id}">${pepSVG(id)}<b>${t}</b><small>${dShort(have[id])}</small></button>` : `<div class="pepc">${mystPep()}<b>${t}</b><small>${c}</small></div>`).join('')}</div>`).join('')}
</main>${tabbar()}`;
}

function reglagesView() {
  const R = F.reglages, rev = B.revenusMensuels(RECS), ch = B.chargesMensuelles(RECS);
  const it = (act, t, s) => `<button class="item" data-act="${act}"><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>${I.chev}</button>`;
  return `${topbar()}<main class="view"><h2>Réglages</h2>
<h4>Mon budget</h4>
${it('recs', 'Prélèvements et virements automatiques', `Ce qui arrive ou part tout seul : ${money(rev, '', true)} de revenus, ${money(ch, '', true)} de prélèvements par mois`)}
${it('paie', 'Jour de paie', `Le ${R.jourPaie} du mois`)}
${it('envavenir', 'Mon épargne du mois', 'Comment elle se construit : prélèvements, virement, total')}
${it('quot', 'Mes dépenses du quotidien', `Courses, carburant, sorties… estimées à ${eu(R.vieCourante || 0, true)} par mois`)}
${it('diag', 'Mon diagnostic et mon objectif d\'épargne', `${(B.PROFILS.find(p => p.id === R.profil) || {}).l || 'Objectif à choisir'} · virement de ${eu(R.virement || 0, true)} par paie`)}
${it('cats', 'Catégories et enveloppes', 'Rattacher chaque catégorie à une enveloppe')}
${it('recal', 'Recaler le solde du compte courant', 'Si l\'appli et votre banque ne disent pas la même chose')}
${it('epedit', 'Mon épargne disponible', eu(epargne(), true))}
<h4>Sur ce téléphone</h4>
<div class="item sw"><span><b>Mode discret</b><small>Montants floutés jusqu'au toucher</small></span><button class="tog" data-act="discret" aria-pressed="${discret}"><i></i></button></div>
<div class="item sw"><span><b>Thème sombre</b></span><button class="tog" data-act="theme" aria-pressed="${theme === 'dark'}"><i></i></button></div>
${it('pin', pinHash ? 'Code d\'accès activé' : 'Code d\'accès', pinHash ? 'Toucher pour le retirer' : 'Protéger l\'appli par un code à 4 chiffres')}
<div class="item"><span><b>Notifications</b><small>Rappel du soir et récap du dimanche : bientôt</small></span></div>
<h4>Mes données</h4>
${it('guidego', 'Comment ça marche ?', 'La visite guidée en quatre écrans')}
${it('avis', 'Donner mon avis', 'Une idée, un bug, une remarque')}
${it('csv', 'Exporter mon historique', 'Tableau CSV pour Excel ou Google Sheets')}
<div class="item sw"><span><b>Statistiques d'usage</b><small>Anonymes, pour améliorer l'appli</small></span><button class="tog" data-act="stats" aria-pressed="${!F.statsOff}"><i></i></button></div>
${it('privacy', 'Confidentialité', '')}
<button class="item danger" data-act="wipe"><span><b>${arm === 'wipe' ? 'Touchez encore pour tout effacer' : 'Supprimer mes données budget'}</b><small>${arm === 'wipe' ? 'Définitif : opérations, réglages, escalier' : 'Votre compte reste utilisable pour l\'appli enfants'}</small></span></button>
<h4>Compte</h4>
<div class="item"><span><b>${esc(user.email)}</b><small>Même compte que l'appli enfants C'est Pépite</small></span></div>
<div class="row"><button class="btn ghost full" data-act="logout">Se déconnecter</button></div>
<p class="soft small center">C'est Pépite Budget ${VERSION}</p>
</main>${tabbar()}`;
}

function loginView() {
  const up = loginMode === 'up';
  return `<main class="view login"><div class="welcome">${MASCOT('contente', 'big', 'wave', 'wide')}<h1>${WM}</h1><p class="lead">Votre budget au quotidien, puis votre épargne, sans connecter votre banque.</p></div>
<ul class="promise"><li>Un seul chiffre : ce que vous pouvez dépenser aujourd'hui</li><li>Un rituel à chaque paie pour vous payer en premier</li><li>Pas de connexion bancaire, pas de publicité, données en Europe</li></ul>
<div class="tabs2"><button data-act="lmode" data-v="in" aria-pressed="${!up}">J'ai un compte</button><button data-act="lmode" data-v="up" aria-pressed="${up}">Créer un compte</button></div>
<form class="card" data-form="login"><label>E-mail<input type="email" autocomplete="email" data-f="email" value="${esc(form.email)}" required></label>
<label>Mot de passe<input type="password" autocomplete="${up ? 'new-password' : 'current-password'}" data-f="pw" value="${esc(form.pw)}" required minlength="6"></label>
${up ? '' : '<p class="soft small">Vous utilisez déjà l\'appli enfants C\'est Pépite ? Connectez-vous avec le même compte.</p>'}
${form.err ? `<p class="err">${esc(form.err)}</p>` : ''}
<button class="btn full" type="submit" ${form.busy ? 'disabled' : ''}>${up ? 'Créer mon compte' : 'Me connecter'}</button>
${up ? '' : '<button class="link" type="button" data-act="reset">Mot de passe oublié ?</button>'}</form>
<div class="footlinks"><button class="link" data-act="privacy">Confidentialité</button></div></main>`;
}

function obView() {
  const s = ob.step, { rev, fixes } = obNums();
  const head = (t, p) => `<div class="obh">${MASCOT('clin-doeil', 'ob', 'point', 'wide')}<div><small>Étape ${s + 1} sur 5</small><h2>${t}</h2><p class="soft">${p}</p></div></div><div class="dots">${[0, 1, 2, 3, 4].map(i => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</div>`;
  if (KIDS?.length && !ob.pocheAuto) { ob.pocheAuto = true; ob.kids = true; ob.ch.poche.on = true; ob.ch.poche.j = ob.jour; }
  const chLine = c => { const v = ob.ch[c.k];
    if (c.k === 'poche' && KIDS?.length) return `<div class="ch on"><label class="chk"><input type="checkbox" data-f="ob.ch.poche.on" ${v.on ? 'checked' : ''}><span>Argent de poche : <b>${eu(pocheMois())}</b> par mois</span></label>${v.on ? `<p class="soft small lien">Repris de C'est Pépite. Le montant se mettra à jour tout seul si vous changez une paie. Décochez un enfant pour l'exclure du calcul.</p><div class="lien">${kidsChecks('obpx')}</div><div class="chr"><label class="sm">Versé le<select data-f="ob.ch.poche.j">${Array.from({ length: 31 }, (_, i) => `<option ${String(i + 1) === v.j ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label></div>` : ''}</div>`;
    return `<div class="ch ${v.on ? 'on' : ''}"><label class="chk"><input type="checkbox" data-f="ob.ch.${c.k}.on" ${v.on ? 'checked' : ''}><span>${c.l}</span></label>${v.on ? `<div class="chr">${amt(`ch.${c.k}.m`, v.m)}<label class="sm">le<select data-f="ob.ch.${c.k}.j">${Array.from({ length: 31 }, (_, i) => `<option ${String(i + 1) === v.j ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label></div>` : ''}</div>`; };
  const amt = (f, v, ph = '0') => `<span class="amt"><input inputmode="decimal" data-f="ob.${f}" value="${esc(v)}" placeholder="${ph}"><b>€</b></span>`;
  let body = '';
  if (s === 0) body = head('Vos revenus', 'Commençons par ce qui rentre chaque mois. Des montants approximatifs suffisent, vous pourrez les ajuster.') +
    `<div class="card"><label>Salaire net mensuel${amt('paie', ob.paie)}</label><label>Versé le<select data-f="ob.jour">${Array.from({ length: 31 }, (_, i) => `<option ${String(i + 1) === ob.jour ? 'selected' : ''}>${i + 1}</option>`).join('')}</select><span class="soft small">du mois</span></label>
<label>Un second salaire dans le foyer ? (facultatif)${amt('paie2', ob.paie2)}</label>${ob.paie2 ? `<label>Versé le<select data-f="ob.jour2">${Array.from({ length: 31 }, (_, i) => `<option ${String(i + 1) === ob.jour2 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>` : ''}</div>
<div class="card chlist"><h3>Autres rentrées régulières</h3><p class="soft small">Loyers perçus, allocations familiales, pension, rente… Tout ce qui arrive chaque mois.</p>
${ob.rin.map((x, i) => `<div class="ch on xtra"><div class="xh"><input data-f="ob.rin.${i}.l" value="${esc(x.l)}" placeholder="Nom (ex. loyer Pinel)" maxlength="60"><button class="iconbtn" data-act="obrdel" data-i="${i}" aria-label="Retirer">✕</button></div><div class="chr">${amt(`rin.${i}.m`, x.m)}<label class="sm">le<select data-f="ob.rin.${i}.j">${Array.from({ length: 31 }, (_, d) => `<option ${String(d + 1) === x.j ? 'selected' : ''}>${d + 1}</option>`).join('')}</select></label></div><select class="xcat" data-f="ob.rin.${i}.cat">${RCATS.map(k => `<option value="${k}" ${x.cat === k ? 'selected' : ''}>${B.CATS_IN[k].ic} ${B.CATS_IN[k].label}</option>`).join('')}</select></div>`).join('')}
<div class="pills">${[['loyers', 'Loyers perçus'], ['allocations', 'Allocations'], ['autre', 'Autre rentrée']].map(([k, l]) => `<button class="pill" data-act="obradd" data-c="${k}">+ ${l}</button>`).join('')}</div></div>`;
  if (s === 1) body = head('Ce qui est prélevé chaque mois', 'Cochez ce qui part tout seul de votre compte et indiquez le montant et le jour.') + RULE +
    `<div class="card chlist">${CHARGES.filter(c => !c.kid).map(chLine).join('')}
${ob.extra.map((x, i) => `<div class="ch on xtra"><div class="xh"><input data-f="ob.extra.${i}.l" value="${esc(x.l)}" placeholder="Nom (ex. second crédit immobilier)" maxlength="60"><button class="iconbtn" data-act="obxdel" data-i="${i}" aria-label="Retirer">✕</button></div><div class="chr">${amt(`extra.${i}.m`, x.m)}<label class="sm">le<select data-f="ob.extra.${i}.j">${Array.from({ length: 31 }, (_, d) => `<option ${String(d + 1) === x.j ? 'selected' : ''}>${d + 1}</option>`).join('')}</select></label></div><select class="xcat" data-f="ob.extra.${i}.cat">${XCATS.map(k => `<option value="${k}" ${x.cat === k ? 'selected' : ''}>${B.CATS[k].ic} ${B.CATS[k].label}</option>`).join('')}</select></div>`).join('')}
<button class="btn ghost sm full" data-act="obxadd">+ Ajouter une autre charge</button></div>
<div class="card chlist"><label class="chk kidsq"><input type="checkbox" data-f="ob.kids" ${ob.kids ? 'checked' : ''}><span><b>J'ai des enfants à charge</b></span></label>${ob.kids ? CHARGES.filter(c => c.kid).map(chLine).join('') + '<p class="soft small">L\'argent de poche apparaîtra dans le rituel du jour de paie.</p>' : ''}
<p class="soft small">Total : ${eu(fixes)} par mois${rev ? `, soit ${Math.round(fixes / rev * 100)} % de vos revenus` : ''}.</p></div>`;
  if (s === 4) body = head('Votre point de départ', 'Dernière étape avant le pilotage au jour le jour. L\'appli ne se connecte pas à votre banque : elle part du solde que vous indiquez.') +
    `<div class="card"><label>Solde actuel de votre compte courant${amt('solde', ob.solde)}</label><p class="soft small">Regardez votre appli bancaire. Mettez un signe moins s'il est négatif, par exemple -120.</p>
<label>Épargne déjà disponible (facultatif)${amt('ep', ob.ep)}</label><p class="soft small">Livrets et comptes d'épargne que vous pourriez utiliser en cas d'imprévu. Un montant global suffit. Sans l'épargne de vos enfants : elle leur appartient, et elle ne doit pas servir de coussin à la famille.</p></div>
<label class="chk"><input type="checkbox" data-f="ob.ok" ${ob.ok ? 'checked' : ''}><span>J'accepte la <button class="link" type="button" data-act="privacy">politique de confidentialité</button> de C'est Pépite Budget.</span></label>`;
  if (s === 2) {
    const vieO = vcTotal(ob.vc);
    body = head('Vos dépenses du quotidien', 'Ce que vous payez vous-même au fil du mois, en dehors des prélèvements de l\'étape 2. Une estimation suffit : l\'appli la corrigera avec vos dépenses réelles.') + RULE +
      `<div class="card">${vcInputs('ob.vc', ob.vc)}
<dl class="calc"><div><dt>Revenus</dt><dd>${eu(rev, true)}</dd></div><div><dt>Prélèvements</dt><dd>−${eu(fixes, true)}</dd></div><div><dt>Dépenses du quotidien</dt><dd>−${eu(vieO || 0, true)}</dd></div><div><dt><b>Reste chaque mois</b></dt><dd><b>${eu(rev - fixes - (vieO || 0), true)}</b></dd></div></dl></div>`;
  }
  if (s === 3) {
    const d = B.diagnostic(obDiagIn()), rep = ob.rep || obDefaultRep(), eng = obAvenirEngage();
    const vir = ob.vir != null ? ob.vir : '0';
    const st = (k, l) => `<div class="rep"><span><b>${l}</b></span><span class="stp"><button class="iconbtn" data-act="rep" data-k="${k}" data-d="-5" aria-label="Moins">−</button><b>${rep[k]} %</b><button class="iconbtn" data-act="rep" data-k="${k}" data-d="5" aria-label="Plus">+</button></span><span class="soft">${eu(Math.round(rev * rep[k] / 100), true)}</span></div>`;
    body = head('Votre diagnostic', 'Voici comment se répartit votre budget aujourd\'hui. Choisissez ensuite votre objectif d\'épargne : vous pourrez en changer à tout moment.') + diagHTML(d, ob.prof, 'obprof') +
      `<details class="card" ${ob.manuel ? 'open' : ''}><summary data-act="obmanuel">Ajuster à la main</summary>
${st('essentiel', 'Essentiel')}${st('plaisir', 'Plaisir')}${st('avenir', 'Avenir')}
${rep.essentiel + rep.plaisir + rep.avenir !== 100 ? `<p class="err">Le total fait ${rep.essentiel + rep.plaisir + rep.avenir} % : ajustez pour arriver à 100 %.</p>` : ''}
<label>Virement vers votre épargne à chaque paie${amt('vir', vir)}</label><p class="soft small">C'est ce que vous virerez vous-même sur votre épargne, au rituel du jour de paie.${eng ? ` Il s'ajoute aux ${eu(eng, true)} qui partent déjà chaque mois (crédits, investissement locatif, épargne des enfants).` : ''}</p></details>`;
  }
  const can = s === 0 ? !!parseEuro(ob.paie) : s === 3 ? !!ob.prof && (() => { const r = ob.rep || obDefaultRep(); return r.essentiel + r.plaisir + r.avenir === 100; })() : true;
  return `<main class="view ob">${s === 0 ? installCard() : ''}${body}${ob.err ? `<p class="err">${esc(ob.err)}</p>` : ''}
<div class="row">${s ? '<button class="btn ghost" data-act="obback">Retour</button>' : ''}<button class="btn ${s === 4 ? 'gr' : ''}" data-act="obnext" ${can ? '' : 'disabled'}>${s === 4 ? 'Lancer le pilotage' : s === 2 ? 'Voir mon diagnostic' : s === 3 && !ob.prof ? 'Choisissez un objectif' : 'Continuer'}</button></div>
${s === 0 ? `<div class="footlinks"><button class="link" data-act="logout">Changer de compte</button></div>` : ''}</main>`;
}

/* ---------- feuilles ---------- */
function padSheet() {
  const p = padS, entree = p.sens === 'entree';
  const sugg = entree ? Object.keys(B.CATS_IN) : B.suggest(OPS);
  const catBtn = (k, c) => `<button class="catb ${p.cat === k ? 'on' : ''}" data-act="padcat" data-k="${k}"><span>${c.ic}</span><b>${c.label}</b></button>`;
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'del'];
  return `<div class="sheet pad"><header><div class="tabs2 mini"><button data-act="padsens" data-v="sortie" aria-pressed="${!entree}">Dépense</button><button data-act="padsens" data-v="entree" aria-pressed="${entree}">Rentrée</button></div><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>
<div class="amount ${entree ? 'g' : ''}">${p.buf ? esc(p.buf) : '0'}<span> €</span></div>
<div class="padrow"><div class="pills">${[[today(), 'Aujourd\'hui'], [B.addDays(today(), -1), 'Hier']].map(([d, l]) => `<button class="pill" data-act="paddate" data-v="${d}" aria-pressed="${p.date === d}">${l}</button>`).join('')}<label class="pill datep" aria-pressed="${p.date !== today() && p.date !== B.addDays(today(), -1)}">${p.date !== today() && p.date !== B.addDays(today(), -1) ? dShort(p.date) : 'Autre jour'}<input type="date" data-f="pad.date" value="${p.date}" max="${B.addDays(today(), 60)}"></label></div>
<input class="note" placeholder="Note (facultatif)" data-f="pad.note" value="${esc(p.note)}" maxlength="140">${entree ? '' : `<div class="pills envp"><span class="soft small">Enveloppe :</span>${[[null, 'Auto'], ['essentiel', 'Essentiel'], ['plaisir', 'Plaisir']].map(([k, l]) => `<button class="pill sm" data-act="padenv" data-v="${k || ''}" aria-pressed="${(p.env || null) === k}">${l}</button>`).join('')}</div>`}</div>
<div class="keys">${keys.map(k => `<button data-act="key" data-k="${k}" aria-label="${k === 'del' ? 'Effacer' : k}">${k === 'del' ? I.del : k}</button>`).join('')}</div>
<p class="soft small center">${p.editId ? 'Choisissez la catégorie ou enregistrez' : 'Touchez une catégorie pour enregistrer'}</p>
<div class="cats">${entree ? Object.entries(B.CATS_IN).map(([k, c]) => catBtn(k, c)).join('') : sugg.map(k => catBtn(k, B.CATS[k])).join('') + (p.all ? Object.entries(B.CATS).filter(([k]) => !sugg.includes(k)).map(([k, c]) => catBtn(k, c)).join('') + catBtn('epargne', B.CAT_EPARGNE) : `<button class="catb more" data-act="padall"><span>⋯</span><b>Autres</b></button>`)}</div>
${p.editId ? `<div class="row"><button class="btn danger sm" data-act="opdel">${arm === 'opdel' ? 'Confirmer la suppression' : 'Supprimer'}</button><button class="btn sm" data-act="padsave">Enregistrer</button></div>` : ''}</div>`;
}

function rituelSheet(k) {
  const r = rituelOf(k), step = rituelStep(k), next = B.cycleOf(k, F.reglages.jourPaie, F.reglages.cycle).next;
  const paie = OPS.find(o => o.recurrenceId && o.occ === k && RECS.find(x => x.id === o.recurrenceId)?.estPaie);
  const prel = B.pending(RECS.filter(x => x.sens === 'sortie'), OPS, k, next, B.depuisOf(F));
  const poche = RECS.filter(x => x.categorie === 'enfants' && x.sens === 'sortie' && /poche/i.test(x.libelle || ''));
  const s = (i, t, body, act) => `<li class="rs ${step > i ? 'done' : step === i ? 'cur' : ''}"><span class="tick">${step > i ? I.check : i + 1}</span><div><b>${t}</b>${step === i ? body + act : ''}</div></li>`;
  if (step >= 4) {
    const prev = B.cycleOf(B.addDays(k, -1), F.reglages.jourPaie, F.reglages.cycle), b = bilan(prev.start, prev.next), t = targets(), n = rituelSerie();
    return `<div class="sheet cele">${MASCOT('ravie', 'xl', 'coin', 'wide')}<h3>Rituel fait !</h3><p>${n > 1 ? `${n} cycles d'affilée. ` : ''}Vous vous êtes payé en premier : c'est la meilleure habitude qui soit.</p>
${b.n ? `<section class="card"><h4>Depuis votre dernière paie</h4><dl class="calc">${['essentiel', 'plaisir'].map(e => `<div><dt>${B.ENV[e].label}</dt><dd>${money(b.dep[e])} <small class="soft">/ ${eu(t[e], true)}</small></dd></div>`).join('')}<div><dt>Mis de côté</dt><dd class="g">${money(b.ep)}</dd></div></dl></section>` : ''}
<button class="btn full" data-act="close">Voir mon nouveau chiffre du jour</button></div>`;
  }
  return `<div class="sheet rit"><header><h3>Votre paie est arrivée</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>
<div class="say">${MASCOT('ravie', 'hm', 'coin')}<p>Quatre gestes, deux minutes. C'est le moment de vous payer en premier.</p></div>
<ol class="rsteps">
${s(0, r.avantInscription ? 'Paie reçue (déjà comprise dans votre solde de départ)' : 'Paie reçue', '', '')}
${s(1, 'Mettre de côté', `<div class="pills dest"><span class="soft small">Vers :</span>${[['precaution', 'Épargne de précaution'], ['placement', 'Placements']].map(([d, l]) => `<button class="pill sm" data-act="ritdest" data-v="${d}" aria-pressed="${ritDest() === d}">${l}</button>`).join('')}</div><p class="soft small">${ritDest() === 'precaution' ? 'Livrets et comptes disponibles à tout moment : ils font grossir votre coussin.' : 'Bourse, PEA, assurance-vie, immobilier, crypto… : c\'est votre choix. Ils comptent dans l\'enveloppe Avenir, pas dans le coussin de sécurité.'}</p><label class="ritvir">Montant viré<span class="amt"><input inputmode="decimal" data-f="sheet.vir" value="${esc(sheet.vir ?? inEuro(F.reglages.virement || 0))}"><b>€</b></span></label><p class="soft small">Faites le virement dans votre appli bancaire, puis revenez cocher. Si vous changez le montant, il deviendra votre virement habituel. ${paie ? `Paie reçue : ${eu(paie.montant)}.` : ''}</p>`, (r.avantInscription ? `<div class="row"><button class="btn gr sm" data-act="rdo" data-k="${k}" data-s="epargne" data-v="avant">Déjà fait avant mon inscription</button><button class="btn sm" data-act="rdo" data-k="${k}" data-s="epargne">Je le fais maintenant</button></div><p class="soft small">« Déjà fait » : l'argent était déjà parti quand vous avez indiqué votre solde, il n'est pas retiré une seconde fois.</p><button class="link" data-act="rdo" data-k="${k}" data-s="epargne" data-v="skip">Pas ce mois-ci</button>` : `<div class="row"><button class="btn gr sm" data-act="rdo" data-k="${k}" data-s="epargne">C'est fait</button><button class="btn ghost sm" data-act="rdo" data-k="${k}" data-s="epargne" data-v="skip">Pas ce mois-ci</button></div>`))}
${s(2, 'Vérifier les prélèvements du cycle', `<ul class="prel">${prel.map(p => `<li><span>${esc(p.r.libelle)} <small class="soft">${dShort(p.d)}</small></span>${money(p.r.montant)}</li>`).join('') || '<li class="soft">Aucun prélèvement prévu.</li>'}</ul><p class="small">Total : <b>${eu(prel.reduce((a, p) => a + p.r.montant, 0))}</b>. Gardez cette somme sur le compte courant.</p>`, `<div class="row"><button class="btn gr sm" data-act="rdo" data-k="${k}" data-s="prelev">J'ai vérifié</button></div>`)}
${s(3, 'L\'argent de poche des enfants', poche.length ? `<p class="soft small">${poche.map(x => `${esc(x.libelle)} : ${eu(x.montant)}`).join(', ')}</p>` : `<p class="soft small">Aucun argent de poche prévu. Vous pouvez l'ajouter dans Réglages, comme opération régulière de la catégorie Enfants dont le nom contient « poche ».</p>`, `<div class="row"><button class="btn gr sm" data-act="rdo" data-k="${k}" data-s="poche">${poche.length ? 'C\'est versé' : 'Terminer'}</button></div>`)}
</ol></div>`;
}

function recsSheet() {
  return `<div class="sheet"><header><h3>Prélèvements et virements automatiques</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>
${RULE}<p class="soft small">Les opérations automatiques sont comptées toutes seules à leur date. Celles « à valider » apparaissent dans « À confirmer ». Le passage de la paie principale lance le rituel.</p>
${RECS.map(r => `<button class="op" data-act="recedit" data-id="${r.id}"><span class="cic">${(r.sens === 'entree' ? B.CATS_IN[r.categorie] : B.CATS[r.categorie] || B.CATS.divers)?.ic || '•'}</span><span class="opt"><b>${esc(r.libelle)}${r.estPaie ? ' <small class="tag">paie</small>' : ''}${r.actif === false ? ' <small class="tag">en pause</small>' : ''}</b><small>${freqTxt(r)} · ${isAuto(r) ? 'automatique' : 'à valider'}</small></span><span class="opm ${r.sens === 'entree' ? 'g' : ''}">${r.sens === 'entree' ? '+' : '−'}${money(r.montant)}</span></button>`).join('')}
<div class="row"><button class="btn sm" data-act="recnew" data-v="sortie">Ajouter une charge</button><button class="btn ghost sm" data-act="recnew" data-v="entree">Ajouter un revenu</button></div></div>`;
}
const jr = j => j === 1 ? '1er' : j;
const freqTxt = r => ({ mensuelle: `Chaque mois, le ${jr(r.jour)}`, hebdomadaire: `Chaque ${JOURS[(r.jour || 0) % 7]}`, trimestrielle: `Chaque trimestre, le ${jr(r.jour)} (à partir de ${MOIS[(r.mois || 1) - 1]})`, annuelle: `Chaque année, le ${jr(r.jour)} ${MOIS[(r.mois || 1) - 1]}` }[r.frequence || 'mensuelle']);

function recEditSheet() {
  const r = sheet.r, cats = r.sens === 'entree' ? B.CATS_IN : B.CATS;
  const opt = (v, l, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`;
  return `<div class="sheet"><header><h3>${r.id ? 'Modifier' : 'Nouvelle opération régulière'}</h3><button class="iconbtn" data-act="${sheet.back === 'abos' ? 'abos' : 'recs'}" aria-label="Retour">‹</button></header>
<label>Nom<input data-f="rec.libelle" value="${esc(r.libelle || '')}" maxlength="60" placeholder="${r.sens === 'entree' ? 'Salaire' : 'Loyer'}"></label>
${r.lienPepite ? `<p class="soft small">Montant repris de l'appli C'est Pépite : <b>${eu(pocheMois())}</b> par mois. Il suit la paie de vos enfants. Décochez un enfant pour l'exclure du calcul.</p>${kidsChecks('px')}<div class="row"><button class="btn ghost sm" data-act="pxfree">Saisir le montant moi-même</button></div>` : `<label>Montant<span class="amt"><input inputmode="decimal" data-f="rec.m" value="${esc(r.m)}"><b>€</b></span></label>`}
<label>Catégorie<select data-f="rec.categorie">${Object.entries(cats).map(([k, c]) => opt(k, `${c.ic} ${c.label}`, r.categorie)).join('')}</select></label>
<label>Fréquence<select data-f="rec.frequence">${[['mensuelle', 'Chaque mois'], ['hebdomadaire', 'Chaque semaine'], ['trimestrielle', 'Chaque trimestre'], ['annuelle', 'Chaque année']].map(([k, l]) => opt(k, l, r.frequence || 'mensuelle')).join('')}</select></label>
${r.frequence === 'hebdomadaire' ? `<label>Jour<select data-f="rec.jour">${[1, 2, 3, 4, 5, 6, 0].map(d => opt(d, JOURS[d], r.jour)).join('')}</select></label>` : `<label>Le<select data-f="rec.jour">${Array.from({ length: 31 }, (_, i) => opt(i + 1, i + 1, r.jour)).join('')}</select></label>`}
${['trimestrielle', 'annuelle'].includes(r.frequence) ? `<label>${r.frequence === 'annuelle' ? 'Mois' : 'Premier mois'}<select data-f="rec.mois">${MOIS.map((m, i) => opt(i + 1, m, r.mois || 1)).join('')}</select></label>` : ''}
<label class="chk"><input type="checkbox" data-f="rec.auto" ${('auto' in r ? r.auto : isAuto(r)) ? 'checked' : ''}><span>${r.sens === 'entree' ? 'Versé automatiquement sur mon compte' : 'Prélevé automatiquement'} : compté tout seul à sa date. Décochez si vous le réglez vous-même (vous le validerez dans « À confirmer »).</span></label>
${r.sens === 'entree' ? `<label class="chk"><input type="checkbox" data-f="rec.estPaie" ${r.estPaie ? 'checked' : ''}><span>C'est ma paie principale (elle déclenche le rituel)</span></label>` : ''}
<label class="chk"><input type="checkbox" data-f="rec.pause" ${r.actif === false ? 'checked' : ''}><span>En pause</span></label>
<div class="row">${r.id ? `<button class="btn danger sm" data-act="recdel">${arm === 'recdel' ? 'Confirmer' : 'Supprimer'}</button>` : ''}<button class="btn sm" data-act="recsave">Enregistrer</button></div></div>`;
}


// Vie courante détaillée : un budget par poste de dépense variable (hors prélèvements).
const RULE = `<div class="rule"><div><b>📅 Prélèvements et virements automatiques</b><span>Ce qui part (ou arrive) tout seul, à une date connue : loyer, crédit, assurance, mutuelle, abonnements, cantine. Si le montant varie un peu (électricité, eau), mettez le montant habituel : vous corrigerez dans l'historique.</span></div><div><b>🛒 Dépenses du quotidien</b><span>Ce que vous payez vous-même, par carte ou en espèces, au fil du mois : courses, carburant, pharmacie, sorties, cadeaux.</span></div></div>`;
const VIECATS = ['courses', 'midi', 'transport', 'sante', 'enfants', 'sorties', 'loisirs', 'shopping', 'cadeaux', 'divers'];
const VIELBL = { transport: 'Carburant et déplacements' };
const VIEHELP = { courses: 'supermarché, drive, marché', midi: 'cantine d\'entreprise, sandwichs', transport: 'carburant, péages, parking, tickets', sante: 'pharmacie, restes à charge', enfants: 'vêtements, fournitures, sorties', sorties: 'restaurants, cafés, cinéma', loisirs: 'sport, culture, hobbies', shopping: 'vêtements, maison, high-tech', cadeaux: 'anniversaires, fêtes', divers: 'le reste' };
const vcTotal = vc => { const vals = VIECATS.map(k => parseEuro(vc?.[k])).filter(v => v != null); return vals.length ? vals.reduce((a, b) => a + b, 0) : null; };
const vcFromF = () => { const bc = F.reglages.budgetsCat; if (bc) return Object.fromEntries(VIECATS.map(k => [k, bc[k] ? inEuro(bc[k]) : ''])); const v = F.reglages.vieCourante; return Object.fromEntries(VIECATS.map(k => [k, k === 'courses' && v ? inEuro(v) : ''])); };
const vcToCents = vc => Object.fromEntries(VIECATS.map(k => [k, parseEuro(vc[k])]).filter(([, v]) => v));
// Part déjà prélevée chaque mois pour une catégorie (abonnement de transport, cantine…) : à ne pas compter deux fois.
const fixeCat = k => F ? RECS.filter(r => r.sens === 'sortie' && r.categorie === k && r.actif !== false).reduce((t, r) => t + B.mensuel(r), 0)
  : ob ? CHARGES.filter(c => c.cat === k && ob.ch[c.k]?.on && (!c.kid || ob.kids)).reduce((t, c) => t + (parseEuro(ob.ch[c.k].m) || 0), 0) + (ob.extra || []).filter(x => x.cat === k).reduce((t, x) => t + (parseEuro(x.m) || 0), 0) : 0;
const vcInputs = (prefix, vc) => `<div class="vc">${VIECATS.map(k => `<label class="vcl"><span>${B.CATS[k].ic} ${VIELBL[k] || B.CATS[k].label}<small>${VIEHELP[k]}${fixeCat(k) ? `<em>déjà prélevé : ${eu(fixeCat(k), true)} par mois, n'indiquez que le reste</em>` : ''}</small></span><span class="amt"><input inputmode="decimal" data-f="${prefix}.${k}" value="${esc(vc[k] || '')}" placeholder="0"><b>€</b></span></label>`).join('')}<div class="vct"><span>Total dépenses du quotidien</span><b>${eu(vcTotal(vc) || 0, true)} par mois</b></div></div>`;
const envProp = () => virCalc(B.revenusMensuels(RECS), sheet.e.avenir, avenirEngage(), B.chargesMensuelles(RECS), vcTotal(sheet.e.vc));

function quotSheet() {
  const vc = sheet.q, vie = vcTotal(vc), mes = vieMesuree(), moy = moyennes();
  return `<div class="sheet"><header><h3>Mes dépenses du quotidien</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>${RULE}
<p class="soft small">Votre budget par mois pour chaque poste. ${moy ? 'Sous chaque poste, la moyenne réellement dépensée sur vos derniers mois complets.' : 'Une estimation suffit : après votre premier mois complet, l\'appli affichera vos dépenses réelles en face.'}</p>
${vcInputs('quot', vc)}${moy ? `<dl class="calc">${VIECATS.filter(k => moy[k]).map(k => `<div><dt>${B.CATS[k].ic} ${VIELBL[k] || B.CATS[k].label}<small>moyenne réelle, prélèvements compris</small></dt><dd>${money(moy[k], '', true)}</dd></div>`).join('')}</dl>` : ''}
${mes != null ? `<p class="soft small">Mesuré sur vos derniers mois, hors prélèvements : <b>${eu(mes, true)}</b> par mois, pour ${eu(vie || 0, true)} estimés.</p>` : ''}
<div class="row"><button class="btn" data-act="quotsave">Enregistrer et voir mon diagnostic</button></div></div>`;
}
function diagSheet() {
  const d = B.diagnostic(diagIn()), cur = F.reglages.profil;
  return `<div class="sheet"><header><h3>Mon diagnostic</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>
<p class="soft small">Calculé à partir de vos revenus, de vos prélèvements et de vos <button class="link" data-act="quot">dépenses du quotidien</button>. Votre virement actuel : <b>${eu(F.reglages.virement || 0, true)}</b> par paie.</p>
${diagHTML(d, sheet.p, 'diagprof')}
<div class="row"><button class="btn gr" data-act="diagsave" ${sheet.p ? '' : 'disabled'}>${sheet.p && sheet.p === cur ? 'Garder cet objectif' : 'Choisir cet objectif'}</button><button class="btn ghost sm" data-act="enveloppes">Réglage fin</button></div></div>`;
}
function enveloppesSheet() {
  const e = sheet.e, rev = B.revenusMensuels(RECS), tot = e.essentiel + e.plaisir + e.avenir;
  const fixes = B.chargesMensuelles(RECS), eng = avenirEngage(), mes = vieMesuree();
  const vie = vcTotal(e.vc), prop = virCalc(rev, e.avenir, eng, fixes, vie);
  const st = (k, l) => `<div class="rep"><span><b>${l}</b></span><span class="stp"><button class="iconbtn" data-act="erep" data-k="${k}" data-d="-5">−</button><b>${e[k]} %</b><button class="iconbtn" data-act="erep" data-k="${k}" data-d="5">+</button></span><span class="soft">${eu(Math.round(rev * e[k] / 100), true)}</span></div>`;
  return `<div class="sheet"><header><h3>Réglage fin</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>
${st('essentiel', 'Essentiel')}${st('plaisir', 'Plaisir')}${st('avenir', 'Avenir')}${tot !== 100 ? `<p class="err">Total : ${tot} %. Il faut arriver à 100 %.</p>` : ''}
<dl class="calc"><div><dt>Revenus</dt><dd>${eu(rev, true)}</dd></div><div><dt>Prélèvements et virements<small>loyer, crédits, assurances, épargne des enfants…</small></dt><dd>−${eu(fixes, true)}</dd></div><div><dt>Dépenses du quotidien<small><button class="link" data-act="quot">modifier</button></small></dt><dd>${vie != null ? '−' + eu(vie, true) : 'à indiquer'}</dd></div><div><dt><b>Ce que vous pouvez épargner</b></dt><dd><b>${vie != null ? eu(Math.max(0, rev - fixes - vie), true) : '?'}</b></dd></div></dl>
${vie != null && eng < rev * e.avenir / 100 && floor10(rev - fixes - vie) > virPropose(rev, e.avenir, eng) ? `<p class="soft small">Votre enveloppe Avenir (${e.avenir} %) limite la proposition à ${eu(virPropose(rev, e.avenir, eng), true)}.</p>` : ''}
<label>Virement vers votre épargne à chaque paie<span class="amt"><input inputmode="decimal" data-f="env.vir" value="${esc(e.vir)}"><b>€</b></span></label>
<p class="soft small">Le montant que vous virez vous-même au rituel du jour de paie. Proposition : <b>${eu(prop, true)}</b>. <button class="link" data-act="virprop">L'utiliser</button></p>
<div class="row"><button class="btn" data-act="envsave" ${tot !== 100 ? 'disabled' : ''}>Enregistrer</button></div></div>`;
}

// Détail d'une enveloppe sur le mois en cours. Avenir : comment se construit l'épargne du mois.
// Dépense moyenne par catégorie sur les derniers mois complets (jusqu'à 6). null tant qu'aucun mois n'est complet.
function moyennes() {
  const cs = moisComplets(6);
  if (!cs.length) return null;
  const t = {};
  for (const c of cs) for (const o of opsM()) if (o.date >= c.start && o.date < c.next && o.sens === 'sortie' && o.categorie !== 'ajustement') t[o.categorie] = (t[o.categorie] || 0) + o.montant;
  for (const k in t) t[k] = Math.round(t[k] / cs.length);
  t._n = cs.length;
  return t;
}
function envDetailSheet(e) {
  const c = curCycle(), m = curMois(), t = targets(), ops = opsM().filter(o => o.date >= m.start && o.date < m.next && B.envOf(o, envMap()) === e);
  const head = `<div class="sheet"><header><h3>${B.ENV[e].label}</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>`;
  if (e !== 'avenir') {
    const byCat = {};
    for (const o of ops) byCat[o.categorie] = (byCat[o.categorie] || 0) + o.montant;
    const moy0 = moyennes() || {};
    for (const k of Object.keys(moy0)) if (k !== '_n' && !(k in byCat) && B.CATS[k] && (envMap()[k] || B.CATS[k].env) === e) byCat[k] = 0;
    for (const [k, v] of Object.entries(F.reglages.budgetsCat || {})) if (v && !(k in byCat) && (envMap()[k] || (B.CATS[k] || {}).env) === e) byCat[k] = 0;
    const rows = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    const dep = rows.reduce((x, [, v]) => x + v, 0);
    const moy = moyennes();
    return head + `<p class="soft">${ENVD[e]}. Prévu en ${nomMois(m.start)} : <b>${eu(t[e], true)}</b> (${F.reglages.repartition[e]} % de vos revenus).</p>
<p class="soft small">${moy ? `« moy. » : moyenne par mois sur ${moy._n > 1 ? `vos ${moy._n} derniers mois complets` : 'votre dernier mois complet'}.` : `La moyenne par mois apparaîtra le 1er ${nomMois(moyDispo())}, après votre premier mois complet.`}</p>
<dl class="calc">${rows.map(([k, v]) => { const bud = (F.reglages.budgetsCat || {})[k]; return `<div><dt>${(B.CATS[k] || B.CATS.divers).ic} ${(B.CATS[k] || B.CATS.divers).label}${bud ? `<div class="gauge mini${v > bud ? ' over' : ''}" style="--c:${B.ENV[e].color}"><i style="width:${Math.min(100, Math.round(v / bud * 100))}%"></i></div>` : ''}</dt><dd>${money(v)}${bud ? `<small class="soft"> / ${eu(bud, true)}</small>` : ''}${moy && moy[k] != null ? `<small class="moy">moy. ${eu(moy[k], true)}</small>` : ''}</dd></div>`; }).join('') || '<div><dt>Rien pour l\'instant</dt><dd></dd></div>'}<div><dt><b>Dépensé</b></dt><dd><b>${money(dep)}</b></dd></div><div><dt>Reste</dt><dd class="${dep > t[e] ? 'err' : 'g'}">${money(t[e] - dep)}</dd></div></dl></div>`;
  }
  const engs = RECS.filter(r => r.sens === 'sortie' && r.actif !== false && AVENIR_CATS.includes(r.categorie));
  const vir = F.reglages.virement || 0, rit = rituelOf(c.start), fait = rit.epargne === true, saute = rit.epargne === 'skip';
  const engTot = engs.reduce((x, r) => x + B.mensuel(r), 0), dep = ops.reduce((x, o) => x + o.montant, 0);
  return head + `<p class="soft">Tout ce qui prépare l'avenir chaque mois : ce qui part déjà tout seul, et le virement que vous faites vous-même.</p>
<h4>1. Ce qui part tout seul chaque mois</h4>
<dl class="calc">${engs.map(r => `<div><dt>${(B.CATS[r.categorie] || {}).ic || ''} ${esc(r.libelle)}<small>${(B.CATS[r.categorie] || {}).label || ''} · ${dShort(B.occurrences(r, c.start, c.next)[0] || c.start)}</small></dt><dd>${money(B.mensuel(r))}</dd></div>`).join('') || '<div><dt>Aucun crédit, investissement ou épargne des enfants enregistré</dt><dd></dd></div>'}<div><dt><b>Sous-total</b></dt><dd><b>${money(engTot)}</b></dd></div></dl>
<h4>2. Votre virement vers votre épargne</h4>
<dl class="calc"><div><dt>Montant prévu à chaque paie<small>${fait ? 'fait pour cette paie' : saute ? 'pas ce mois-ci' : 'à faire au rituel du jour de paie'}</small></dt><dd>${money(vir)}</dd></div></dl>
<h4>3. Le total</h4>
<dl class="calc"><div><dt>Avenir prévu chaque mois</dt><dd><b>${money(engTot + vir)}</b></dd></div><div><dt>Enveloppe Avenir (${F.reglages.repartition.avenir} % des revenus)</dt><dd>${eu(Math.round(B.revenusMensuels(RECS) * F.reglages.repartition.avenir / 100), true)}</dd></div><div><dt>Déjà parti en ${nomMois(m.start)}</dt><dd>${money(dep)}</dd></div></dl>
<p class="soft small">Votre épargne de précaution (le coussin de l'escalier) ne grossit qu'avec le virement de l'étape 2 : les crédits et l'épargne des enfants préparent l'avenir, mais ce n'est pas de l'argent disponible en cas de coup dur.</p>
<div class="row"><button class="btn sm" data-act="diag">Mon objectif d'épargne</button><button class="btn ghost sm" data-act="recs">Mes prélèvements</button></div></div>`;
}

function catsSheet() {
  const map = sheet.map;
  return `<div class="sheet"><header><h3>Catégories et enveloppes</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>
${Object.entries(B.CATS).filter(([k]) => !['remboursement', 'immolocatif', 'epenfants'].includes(k)).map(([k, c]) => { const cur = map[k] || c.env; return `<div class="catrow"><span>${c.ic} ${c.label}</span><span class="pills">${['essentiel', 'plaisir'].map(e => `<button class="pill" data-act="catenv" data-k="${k}" data-v="${e}" aria-pressed="${cur === e}">${B.ENV[e].label}</button>`).join('')}</span></div>`; }).join('')}
<div class="row"><button class="btn" data-act="catsave">Enregistrer</button></div></div>`;
}

function ficheSheet() {
  const lus = (((F.escalier || {}).m3 || {}).actions || {}).fiche;
  return `<div class="sheet"><header><h3>Où ranger une épargne de précaution</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>
<article class="legal"><p>L'épargne de précaution sert aux imprévus : une panne, une facture inattendue, une baisse de revenus. Elle se garde en général sur des supports <b>disponibles à tout moment</b> et <b>sans risque de perte</b>, quitte à rapporter un peu moins.</p>
<p>Les supports souvent utilisés pour cela en France :</p>
<table class="tbl"><thead><tr><th>Support</th><th>Taux</th><th>Plafond</th></tr></thead><tbody>
<tr><td>Livret A</td><td>1,7 % net</td><td>22 950 €</td></tr>
<tr><td>LDDS</td><td>1,7 % net</td><td>12 000 €</td></tr>
<tr><td>LEP (sous conditions de revenus)</td><td>2,5 % net</td><td>10 000 €</td></tr>
<tr><td>Livrets bancaires (moyenne)</td><td>0,34 % brut</td><td>variable</td></tr></tbody></table>
<p class="soft small">Taux en vigueur depuis le 1er août 2026. Prochaine révision du Livret A, du LDDS et du LEP prévue le 1er février 2027. Les intérêts des livrets bancaires sont imposables.</p>
<p>Un taux se compare toujours à la hausse des prix : si les prix montent plus vite que le taux, l'épargne perd un peu de pouvoir d'achat, mais elle reste disponible et garantie, ce qui est son rôle.</p>
<p class="disc">Information générale, identique pour tous. Elle ne constitue pas un conseil en investissement. Pour une recommandation adaptée à votre situation, adressez-vous à un conseiller immatriculé à l'ORIAS.</p></article>
${lus ? '' : '<div class="row"><button class="btn gr full" data-act="fichelu">J\'ai lu la fiche</button></div>'}</div>`;
}

function abosSheet() {
  const abos = RECS.filter(r => r.categorie === 'abonnements' || r.categorie === 'telecom');
  const tot = abos.reduce((s, r) => s + B.mensuel(r), 0);
  return `<div class="sheet"><header><h3>Le tour de vos abonnements</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>
<p>Regardez vos derniers relevés et pensez à tout : vidéo et musique en streaming, stockage en ligne, presse, salle de sport, applis, box TV, jeux, assurances téléphone, dons mensuels.</p>
${abos.length ? `<div class="card">${abos.map(r => `<button class="op" data-act="recedit" data-id="${r.id}" data-b="abos"><span class="opt"><b>${esc(r.libelle)}</b><small>${freqTxt(r)}</small></span><span class="opm">${money(r.montant)}${r.frequence && r.frequence !== 'mensuelle' ? `<small class="soft"> soit ${eu(B.mensuel(r))}/mois</small>` : ''}</span></button>`).join('')}<p class="small">Soit <b>${eu(tot * 12, true)} par an</b>.</p></div>` : ''}
<p class="soft small">Détaillez-les un par un : chacun a sa date de prélèvement, certains sont annuels, et c'est en les voyant côte à côte qu'on repère ceux qui ne servent plus. Pensez ensuite à retirer la ligne globale saisie au premier lancement.</p>
<div class="pills">${ABOS.map(a => `<button class="pill" data-act="recnew" data-v="sortie" data-c="abonnements" data-l="${a}">+ ${a}</button>`).join('')}</div>
<p class="soft small">Un abonnement payé pour votre activité professionnelle n'a pas sa place ici : il relève des comptes de l'entreprise.</p>
<div class="row"><button class="btn ghost sm" data-act="recnew" data-v="sortie" data-c="abonnements">Autre abonnement</button><button class="btn gr sm" data-act="abosok">J'ai fait le tour</button></div></div>`;
}

function marcheSheet(ns) {
  const M = marches(), n = Math.max(...ns), m = M.find(x => x.n === n);
  if (ns.length > 1 || m.parEpargne || (m.acquise && !m.actions.every(a => a.done))) {
    return `<div class="sheet cele">${MASCOT(n === 3 ? 'cest-pepite' : 'fiere', 'xl', n === 3 ? 'flag' : 'wave', 'wide')}<h3>${ns.length > 1 ? `${ns.length} marches déjà acquises !` : `Marche ${n} déjà acquise !`}</h3>
<p>Votre épargne disponible atteint déjà ${ns.length > 1 ? 'leurs objectifs' : 'son objectif'} : ${ns.map(k => `<b>${M[k - 1].titre}</b>`).join(' et ')}. Bravo, vous partez avec une longueur d'avance.</p>
<p class="soft">Les autres actions de ${ns.length > 1 ? 'ces marches' : 'cette marche'} restent à cocher si vous le souhaitez. ${M.find(x => !x.ok && !ns.includes(x.n)) ? `Votre prochaine marche : ${M.find(x => !x.ok && !ns.includes(x.n)).titre}.` : ''}</p>
<button class="btn full" data-act="close">Continuer</button></div>`;
  }
  return `<div class="sheet cele">${MASCOT(n === 3 ? 'cest-pepite' : 'fiere', 'xl', n === 3 ? 'flag' : 'wave', 'wide')}<h3>${n === 3 ? 'C\'est Pépite !' : `Marche ${n} franchie !`}</h3><p><b>${m.titre}</b> : ${m.but}</p>
${n < 3 ? `<p class="soft">Prochaine marche : ${marches()[n].titre}.</p>` : '<p class="soft">Votre coussin est constitué. Les marches suivantes arrivent bientôt dans l\'appli.</p>'}
<button class="btn full" data-act="close">Continuer</button></div>`;
}

function simpleSheet(t, body, foot) { return `<div class="sheet"><header><h3>${t}</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>${body}${foot || ''}</div>`; }

function sheetView() {
  if (!sheet) return '';
  let h = '';
  const t = sheet.t;
  if (t === 'pad') h = padSheet();
  else if (t === 'rituel') h = rituelSheet(sheet.k);
  else if (t === 'recs') h = recsSheet();
  else if (t === 'rec') h = recEditSheet();
  else if (t === 'env') h = enveloppesSheet();
  else if (t === 'quot') h = quotSheet();
  else if (t === 'diag') h = diagSheet();
  else if (t === 'cats') h = catsSheet();
  else if (t === 'envdet') h = envDetailSheet(sheet.e);
  else if (t === 'sante') h = santeSheet();
  else if (t === 'fiche') h = ficheSheet();
  else if (t === 'abos') h = abosSheet();
  else if (t === 'marche') h = marcheSheet(sheet.ns || [sheet.n]);
  else if (t === 'bienvenue') { const c = calc(); h = `<div class="sheet cele">${MASCOT('contente', 'xl', 'wave', 'wide')}<h3>Bienvenue !</h3><p>Voici votre premier chiffre du jour : <b>${eu(Math.max(0, c.parJour), true)}</b> par jour jusqu'à votre prochaine paie.</p><p class="soft">Notez chaque dépense avec le bouton +, confirmez vos opérations régulières quand elles tombent, et laissez-vous guider par l'escalier.</p><button class="btn full" data-act="guidego">Comment ça marche ?</button></div>`; }
  else if (t === 'recal') h = simpleSheet('Recaler le solde', `<p>Ouvrez votre appli bancaire et indiquez le solde réel de votre compte courant. L'écart sera noté comme un ajustement dans l'historique.</p><p class="soft small">Solde estimé par l'appli : ${eu(calc().solde)}</p><label>Solde réel<span class="amt"><input inputmode="decimal" data-f="sheet.v" value="${esc(sheet.v || '')}" placeholder="-120 ou 1 243,50"><b>€</b></span></label>`, `<div class="row"><button class="btn" data-act="recalsave">Enregistrer</button></div>`);
  else if (t === 'ep') h = simpleSheet('Mon épargne disponible', `<p>Le total de ce que vous avez de côté et pourriez utiliser en cas d'imprévu (livrets, comptes d'épargne), sans l'épargne de vos enfants. L'appli ne le voit pas : c'est vous qui le tenez à jour.</p><label>Montant<span class="amt"><input inputmode="decimal" data-f="sheet.v" value="${esc(sheet.v ?? inEuro(epargne()))}"><b>€</b></span></label>`, `<div class="row"><button class="btn" data-act="epsave">Enregistrer</button></div>`);
  else if (t === 'paie') h = simpleSheet('Jour de paie', `<label>Jour de paie<select data-f="sheet.j">${Array.from({ length: 31 }, (_, i) => `<option ${i + 1 === Number(sheet.j) ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label><p class="soft small">Le chiffre du jour court jusqu'à votre prochaine paie : c'est elle qui remet de l'argent sur le compte. Les enveloppes, bilans et moyennes se suivent au mois civil, du 1er au dernier jour. Une paie reçue à partir du 20 compte pour le mois suivant, puisque c'est elle qui le finance.</p>`, `<div class="row"><button class="btn" data-act="paiesave">Enregistrer</button></div>`);
  else if (t === 'mois') h = simpleSheet('La taille de votre coussin', `<p>On conseille souvent 3 mois de dépenses essentielles, et plutôt 6 si vos revenus sont irréguliers (indépendant, intérim, primes variables).</p><div class="pills">${[3, 4, 5, 6].map(n => `<button class="pill" data-act="moisset" data-v="${n}" aria-pressed="${(F.reglages.moisCoussin || 3) === n}">${n} mois</button>`).join('')}</div><p class="soft small">Soit ${eu(besoin() * (F.reglages.moisCoussin || 3), true)} avec ${F.reglages.moisCoussin || 3} mois.</p>`, `<div class="row"><button class="btn gr" data-act="moisok">Valider</button></div>`);
  else if (t === 'occ') h = simpleSheet('Modifier avant de confirmer', `<p>${esc(sheet.r.libelle)}, prévu ${dDay(sheet.d)}.</p><label>Montant réel<span class="amt"><input inputmode="decimal" data-f="sheet.v" value="${esc(sheet.v)}"><b>€</b></span></label>`, `<div class="row"><button class="btn gr" data-act="occsave">Confirmer</button></div>`);
  else if (t === 'avis') h = simpleSheet('Donner mon avis', `<p class="soft">Une idée, un bug, une remarque : tout est lu.</p><textarea data-f="sheet.v" rows="6" maxlength="2000">${esc(sheet.v || '')}</textarea>`, `<div class="row"><button class="btn" data-act="avissend">Envoyer</button></div>`);
  else if (t === 'pin') h = simpleSheet(pinHash ? 'Retirer le code' : 'Choisir un code', pinHash ? '<p>Le code d\'accès sera retiré de ce téléphone.</p>' : `<p>4 chiffres, demandés à chaque ouverture sur ce téléphone.</p><input class="pinin" inputmode="numeric" maxlength="4" data-f="sheet.v" value="${esc(sheet.v || '')}" autocomplete="off">`, `<div class="row"><button class="btn" data-act="pinsave">${pinHash ? 'Retirer' : 'Activer'}</button></div>`);
  else if (t === 'guide') h = guideSheet();
  else if (t === 'peps') { const ids = sheet.ids; h = `<div class="sheet cele">${MASCOT('eblouie', 'xl', 'wave', 'wide')}<h3>${ids.length > 1 ? `${ids.length} nouvelles pépites !` : 'Nouvelle pépite !'}</h3>${ids.length === 1 ? `${pepSVG(ids[0], 'pep big')}<p><b>${PEP[ids[0]].t}</b> : ${PEP[ids[0]].c.charAt(0).toLowerCase() + PEP[ids[0]].c.slice(1)}.</p><p class="soft small">Une pépite ${MATS[PEP[ids[0]].mat].mat}.</p>` : `<div class="pepgrid">${ids.map(id => `<div class="pepc on">${pepSVG(id)}<b>${PEP[id].t}</b></div>`).join('')}</div>`}<button class="btn full" data-act="close">Continuer</button><button class="link" data-act="go" data-v="pepites">Voir ma collection</button></div>`; }
  else if (t === 'pepzoom') { const id = sheet.id; h = `<div class="sheet cele">${pepSVG(id, 'pep big')}<h3>${PEP[id].t}</h3><p>${PEP[id].c}.</p><p class="soft small">Une pépite ${MATS[PEP[id].mat].mat}, gagnée le ${dLong((F.pepites || {})[id] || today())}.</p><button class="btn full" data-act="close">Fermer</button></div>`; }
  else if (t === 'installhow') h = simpleSheet('Installer l\'appli', isIOS ? `<ol class="steps"><li>Ouvrez cette page dans <b>Safari</b>.</li><li>Touchez le bouton <b>Partager</b> (le carré avec une flèche vers le haut).</li><li>Choisissez <b>Sur l'écran d'accueil</b>, puis <b>Ajouter</b>.</li></ol>` : `<ol class="steps"><li>Ouvrez cette page dans <b>Chrome</b>.</li><li>Touchez le menu <b>⋮</b> en haut à droite.</li><li>Choisissez <b>Installer l'application</b> ou <b>Ajouter à l'écran d'accueil</b>.</li></ol>`, '<div class="row"><button class="btn full" data-act="close">J\'ai compris</button></div>');
  else if (t === 'privacy') h = `<div class="sheet">${privacyHTML({ contact: CONTACT, back: 'close' })}</div>`;
  return `<div class="scrim" data-act="scrim">${h}</div>`;
}

function lockView() {
  return `<main class="view lockv">${MASCOT('clin-doeil', 'big', 'rest', 'wide')}<h2>Code d'accès</h2><div class="pindots">${[0, 1, 2, 3].map(i => `<i class="${i < pinBuf.length ? 'on' : ''}"></i>`).join('')}</div>${pinErr ? '<p class="err">Code incorrect.</p>' : ''}
<div class="keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map(k => k ? `<button data-act="pinkey" data-k="${k}">${k === 'del' ? I.del : k}</button>` : '<span></span>').join('')}</div>
<button class="link" data-act="logout">Code oublié ? Se déconnecter</button></main>`;
}

function render() {
  let h;
  if (route === 'confidentialite' && !user) h = `<main class="view">${privacyHTML({ contact: CONTACT, back: 'unroute' })}</main>`;
  else if (!authReady) h = `<main class="view splash">${MASCOT('contente', 'big', 'rest', 'wide')}</main>`;
  else if (!user) h = loginView() + sheetView();
  else if (!unlocked) h = lockView();
  else if (!fLoaded) h = `<main class="view splash">${MASCOT('contente', 'big', 'rest', 'wide')}<p class="soft">Chargement…</p></main>`;
  else if (!F) h = ob ? obView() + sheetView() : `<main class="view splash">${MASCOT('contente', 'big', 'rest', 'wide')}</main>`;
  else h = ({ home: homeView, hist: histView, escalier: escalierView, reglages: reglagesView, pepites: pepitesView }[view] || homeView)() + sheetView();
  if (toast) h += `<div class="toast" role="status"><span>${esc(toast.msg)}${toast.small ? `<small>${esc(toast.small)}</small>` : ''}</span>${toast.undo ? '<button data-act="undo">Annuler</button>' : ''}</div>`;
  Idiomorph.morph($app, typo(h), { morphStyle: 'innerHTML' });
  document.body.classList.toggle('noscroll', !!sheet);
}

/* ---------- actions ---------- */
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('pepite-budget:' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
function exportCSV() {
  const rows = [['date', 'sens', 'categorie', 'enveloppe', 'montant', 'note']].concat(OPS.map(o => [o.date, o.sens, catLbl(o).label, B.envOf(o, envMap()) || '', (o.sens === 'entree' ? 1 : -1) * o.montant / 100, o.note || '']));
  const csv = '﻿' + rows.map(r => r.map(v => `"${String(v).replace('.', typeof v === 'number' ? ',' : '.').replace(/"/g, '""')}"`).join(';')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `pepite-budget-${today()}.csv`; a.click();
}
async function wipe() {
  for (const n of ['operations', 'recurrences', 'usage']) {
    const s = await getDocs(col(n)); let b = writeBatch(db), i = 0;
    for (const d of s.docs) { b.delete(d.ref); if (++i % 400 === 0) { await b.commit(); b = writeBatch(db); } }
    await b.commit();
  }
  await deleteDoc(fRef());
  subsF.forEach(f => f()); subsF = []; OPS = []; RECS = []; ob = newOb(); view = 'home';
}

const ACT = {
  go: el => { view = el.dataset.v; sheet = null; arm = null; scrollTo(0, 0); },
  add: () => openPad(),
  close: () => { sheet = null; arm = null; showPepites(); },
  scrim: (el, e) => { if (e.target === el && sheet?.t !== 'rituel') { sheet = null; arm = null; } },
  calc: () => { showCalc = !showCalc; },
  discret: () => { discret = !discret; ls.set('pb-discret', discret ? '1' : '0'); },
  theme: () => { theme = theme === 'dark' ? 'light' : 'dark'; ls.set('pb-theme', theme); document.documentElement.dataset.theme = theme; },
  lmode: el => { loginMode = el.dataset.v; form.err = ''; },
  reset: async () => { if (!form.email) { form.err = 'Indiquez votre e-mail, puis touchez de nouveau « Mot de passe oublié ».'; return; } try { await sendPasswordResetEmail(auth, form.email); flash('E-mail envoyé', 'Suivez le lien pour choisir un nouveau mot de passe.'); } catch (e) { form.err = 'Envoi impossible. Vérifiez l\'adresse.'; } },
  logout: async () => { await signOut(auth); view = 'home'; sheet = null; ob = null; ls.set('pb-pin', ''); pinHash = ''; unlocked = true; },
  privacy: () => { sheet = { t: 'privacy' }; },
  install: async () => { if (!installEv) return; const e = installEv; installEv = null; e.prompt(); await e.userChoice.catch(() => {}); },
  installhow: () => { sheet = { t: 'installhow' }; },
  ritdest: el => { sheet.dest = el.dataset.v; },
  ritstart: async el => { const k = el.dataset.k, avant = k < B.depuisOf(F); await updateDoc(fRef(), { [`rituels.${k}.montant`]: true, ...(avant ? { [`rituels.${k}.avantInscription`]: true } : {}), [`rituels.${k}.debut`]: Date.now() }); sheet = { t: 'rituel', k }; },
  zero: async el => { await updateDoc(fRef(), { jours0: arrayUnion(el.dataset.d) }); usage('zero'); flash('Journée sans dépense notée', 'Bravo, ça compte dans votre série.'); },
  guidego: () => { sheet = { t: 'guide', i: 0 }; },
  guidenext: () => { sheet.i = Math.min(GUIDE.length - 1, (sheet.i || 0) + 1); },
  guideprev: () => { sheet.i = Math.max(0, (sheet.i || 0) - 1); },
  guideend: () => { ls.set('pb-guide', '1'); sheet = null; showPepites(); },
  pepzoom: el => { sheet = { t: 'pepzoom', id: el.dataset.id }; },
  installoff: () => { installHide = true; ls.set('pb-install-off', '1'); },
  unroute: () => { route = ''; history.replaceState(null, '', location.pathname); },
  // premier lancement
  obnext: () => { ob.err = ''; if (ob.step === 4) return finishOb(); ob.step++; if (ob.step === 3 && !ob.manuel) obChoisir(ob.prof || B.diagnostic(obDiagIn()).reco); saveOb(); scrollTo(0, 0); },
  obprof: el => { obChoisir(el.dataset.v); saveOb(); },
  obmanuel: () => { ob.manuel = !ob.manuel; },
  obback: () => { ob.step = Math.max(0, ob.step - 1); },
  obradd: el => { const c = el.dataset.c; ob.rin.push({ l: c === 'autre' ? '' : B.CATS_IN[c].label, m: '', j: '5', cat: c }); },
  obrdel: el => { ob.rin.splice(Number(el.dataset.i), 1); },
  obpx: el => { const id = el.dataset.id, ex = new Set(pocheExclus()); el.checked ? ex.delete(id) : ex.add(id); ob.pocheExclus = [...ex]; },
  px: async el => { const id = el.dataset.id, ex = new Set(pocheExclus()); el.checked ? ex.delete(id) : ex.add(id); await updateDoc(fRef(), { 'reglages.pocheExclus': [...ex] }); F.reglages.pocheExclus = [...ex]; syncPoche(); },
  pxfree: async () => { await updateDoc(doc(col('recurrences'), sheet.r.id), { lienPepite: false, libelle: 'Argent de poche' }); sheet.r.lienPepite = false; sheet.r.libelle = 'Argent de poche'; flash('Montant libre', 'Modifiez-le puis enregistrez.'); },
  obxadd: () => { ob.extra.push({ l: '', m: '', j: '1', cat: 'logement' }); },
  obxdel: el => { ob.extra.splice(Number(el.dataset.i), 1); },
  rep: el => { ob.rep = ob.rep || obDefaultRep(); const k = el.dataset.k; ob.rep[k] = Math.max(0, Math.min(100, ob.rep[k] + Number(el.dataset.d))); },
  // saisie
  key: el => { padS.buf = B.padPress(padS.buf, el.dataset.k); },
  padsens: el => { padS.sens = el.dataset.v; padS.cat = null; },
  paddate: el => { padS.date = el.dataset.v; },
  padall: () => { padS.all = true; },
  padenv: el => { padS.env = el.dataset.v || null; },
  padcat: el => { if (padS.editId) { padS.cat = el.dataset.k; return savePad(padS.cat); } return savePad(el.dataset.k); },
  padsave: () => savePad(padS.cat || (padS.sens === 'entree' ? 'autre' : 'divers')),
  editop: el => { const o = OPS.find(x => x.id === el.dataset.id); if (o) editOp(o); },
  opdel: async () => { if (arm !== 'opdel') { arm = 'opdel'; return; } const o = OPS.find(x => x.id === padS.editId); await deleteDoc(doc(col('operations'), padS.editId)); if (o?.sens === 'epargne') updateDoc(fRef(), { epargne: increment(-o.montant) }); arm = null; sheet = null; flash('Supprimé'); },
  undo: async () => { const u = toast?.undo; if (!u) return; await deleteDoc(doc(col('operations'), u.id)); if (u.ep) updateDoc(fRef(), { epargne: increment(-u.ep) }); toast = null; flash('Annulé'); },
  // échéances
  occok: el => confirmOcc(el.dataset.r, el.dataset.d),
  occedit: el => { const r = RECS.find(x => x.id === el.dataset.r); sheet = { t: 'occ', r, d: el.dataset.d, v: inEuro(r.montant) }; },
  occsave: () => { const v = parseEuro(sheet.v); if (v == null) return flash('Montant invalide'); const { r, d } = sheet; sheet = null; return confirmOcc(r.id, d, v); },
  rdo: el => rituelDo(el.dataset.k, el.dataset.s, el.dataset.v || true),
  // solde
  recalok: () => { updateDoc(fRef(), { recaleLe: today(), recalN: increment(1), recalPrecis: true }); },
  recal: () => { sheet = { t: 'recal', v: '' }; },
  recalsave: async () => {
    const real = parseSigned(sheet.v);
    if (real == null) return flash('Montant invalide');
    const diff = real - calc().solde;
    if (diff) await addDoc(col('operations'), { sens: diff > 0 ? 'entree' : 'sortie', montant: Math.abs(diff), categorie: 'ajustement', date: today(), note: 'Recalage du solde', auteur: user.uid, creeLe: Date.now(), via: 'recalage' });
    await updateDoc(fRef(), { recaleLe: today(), recalN: increment(1), ...(Math.abs(diff) <= 1000 ? { recalPrecis: true } : {}) }); sheet = null; flash('Solde recalé', diff ? `Écart de ${eu(Math.abs(diff))} noté dans l'historique` : '');
  },
  epedit: () => { sheet = { t: 'ep' }; },
  epsave: async () => { const v = parseEuro(sheet.v ?? inEuro(epargne())); if (v == null) return flash('Montant invalide'); await updateDoc(fRef(), { epargne: v }); sheet = null; flash('Épargne mise à jour'); },
  // historique
  htab: el => { histTab = el.dataset.v; },
  fenv: el => { filt.env = el.dataset.v; },
  // escalier
  action: el => {
    const k = el.dataset.k, m = el.dataset.m, a = el.dataset.a;
    if (k === 'abos') sheet = { t: 'abos' };
    else if (k === 'fiche') sheet = { t: 'fiche' };
    else if (k === 'mois') sheet = { t: 'mois' };
    else updateDoc(fRef(), { [`escalier.m${m}.actions.${a}`]: today() });
  },
  fiche: () => { sheet = { t: 'fiche' }; },
  abos: () => { sheet = { t: 'abos' }; },
  fichelu: async () => { await updateDoc(fRef(), { 'escalier.m3.actions.fiche': today() }); sheet = null; },
  abosok: async () => { await updateDoc(fRef(), { 'escalier.m1.actions.abos': today() }); sheet = null; },
  moisset: el => { updateDoc(fRef(), { 'reglages.moisCoussin': Number(el.dataset.v) }); },
  moisok: async () => { await updateDoc(fRef(), { 'escalier.m3.actions.mois': today() }); sheet = null; },
  // réglages
  recs: () => { sheet = { t: 'recs' }; arm = null; },
  recedit: el => { const r = RECS.find(x => x.id === el.dataset.id); sheet = { t: 'rec', back: el.dataset.b || 'recs', r: { ...r, m: inEuro(r.montant) } }; },
  recnew: el => { const s = el.dataset.v; sheet = { t: 'rec', back: sheet?.t === 'abos' ? 'abos' : 'recs', r: { sens: s, libelle: el.dataset.l || '', m: '', categorie: el.dataset.c || (s === 'entree' ? 'salaire' : 'logement'), frequence: 'mensuelle', jour: s === 'entree' ? F.reglages.jourPaie : 1, actif: true } }; },
  recsave: async () => {
    const r = sheet.r, m = parseEuro(r.m);
    if (!m) return flash('Indiquez un montant');
    const data = { libelle: (r.libelle || '').trim() || (B.CATS[r.categorie] || B.CATS_IN[r.categorie] || {}).label || 'Opération', sens: r.sens, montant: m, categorie: r.categorie, frequence: r.frequence || 'mensuelle', jour: Number(r.jour) || 1, mois: Number(r.mois) || 1, actif: !r.pause && r.actif !== false ? true : false, estPaie: !!r.estPaie };
    if ('pause' in r) data.actif = !r.pause;
    data.manuel = !('auto' in r ? r.auto : isAuto(r));
    if (data.estPaie) for (const x of RECS) if (x.estPaie && x.id !== r.id) await updateDoc(doc(col('recurrences'), x.id), { estPaie: false });
    if (r.id) await updateDoc(doc(col('recurrences'), r.id), data); else await addDoc(col('recurrences'), { ...data, creeLe: Date.now() });
    if (data.estPaie && data.frequence === 'mensuelle' && data.jour !== F.reglages.jourPaie) await updateDoc(fRef(), { 'reglages.jourPaie': data.jour });
    sheet = { t: sheet.back === 'abos' ? 'abos' : 'recs' }; flash('Enregistré');
  },
  recdel: async () => { if (arm !== 'recdel') { arm = 'recdel'; return; } await deleteDoc(doc(col('recurrences'), sheet.r.id)); arm = null; sheet = { t: sheet.back === 'abos' ? 'abos' : 'recs' }; },
  paie: () => { sheet = { t: 'paie', j: F.reglages.jourPaie, c: F.reglages.cycle }; },
  cyc: el => { sheet.c = el.dataset.v; },
  paiesave: async () => { const j = Number(sheet.j); await updateDoc(fRef(), { 'reglages.jourPaie': j, 'reglages.cycle': 'paie' }); const p = paieRec(); if (p && p.frequence !== 'hebdomadaire') await updateDoc(doc(col('recurrences'), p.id), { jour: j }); sheet = null; flash('Enregistré'); },
  enveloppes: () => { sheet = { t: 'env', e: { ...F.reglages.repartition, vir: inEuro(F.reglages.virement || 0) || '0', vc: vcFromF() } }; },
  erep: el => { const k = el.dataset.k; sheet.e[k] = Math.max(0, Math.min(100, sheet.e[k] + Number(el.dataset.d))); if (k === 'avenir') sheet.e.vir = inEuro(envProp()) || '0'; },
  virprop: () => { sheet.e.vir = inEuro(envProp()) || '0'; },
  quot: () => { sheet = { t: 'quot', q: vcFromF() }; },
  quotsave: async () => { const vc = sheet.q; await updateDoc(fRef(), { 'reglages.vieCourante': vcTotal(vc) ?? null, 'reglages.budgetsCat': vcToCents(vc) }); F.reglages.budgetsCat = vcToCents(vc); sheet = { t: 'diag', p: F.reglages.profil || null }; flash('Enregistré', 'Votre diagnostic est à jour.'); },
  diag: () => { sheet = { t: 'diag', p: F.reglages.profil || null }; },
  diagprof: el => { sheet.p = el.dataset.v; },
  diagsave: async () => { const d = B.diagnostic(diagIn()), p = d.profils.find(x => x.id === sheet.p); if (!p) return; await updateDoc(fRef(), { 'reglages.profil': p.id, 'reglages.repartition': B.repartitionPour(d, p.pct), 'reglages.virement': p.vir }); sheet = null; flash(`${p.l} : ${eu(p.vir, true)} par paie`, 'Votre prochain rituel du jour de paie vous proposera ce virement.'); },
  envsave: async () => { const e = sheet.e, v = parseEuro(e.vir) ?? 0, vie = vcTotal(e.vc); await updateDoc(fRef(), { 'reglages.repartition': { essentiel: e.essentiel, plaisir: e.plaisir, avenir: e.avenir }, 'reglages.virement': v, 'reglages.vieCourante': vie ?? null, 'reglages.budgetsCat': vcToCents(e.vc) }); sheet = null; flash('Enregistré', 'Les jauges changent tout de suite. Le chiffre du jour, lui, dépend de votre solde, de vos charges à venir et de l\'épargne pas encore virée.'); },
  envavenir: () => { sheet = { t: 'envdet', e: 'avenir' }; },
  envdet: el => { sheet = { t: 'envdet', e: el.dataset.e }; },
  sante: () => { sheet = { t: 'sante' }; },
  logset: async el => { await updateDoc(fRef(), { 'reglages.logement': el.dataset.v }); },
  ajustok: async el => { const mc = moisComplets(3), bc = { ...(F.reglages.budgetsCat || {}) }; for (const a of B.ajustements(OPS, bc, mc, VIECATS)) bc[a.k] = a.prop; const vie = VIECATS.reduce((x, k) => x + (bc[k] || 0), 0); await updateDoc(fRef(), { 'reglages.budgetsCat': bc, 'reglages.vieCourante': vie || null, [`ajust.${el.dataset.m}`]: 'ajuste' }); flash('Budgets ajustés', 'Le virement d\'épargne proposé au prochain rituel en tient compte.'); },
  ajustnon: async el => { await updateDoc(fRef(), { [`ajust.${el.dataset.m}`]: 'garde' }); flash('Budgets gardés'); },
  cats: () => { sheet = { t: 'cats', map: { ...envMap() } }; },
  catenv: el => { sheet.map[el.dataset.k] = el.dataset.v; },
  catsave: async () => { await updateDoc(fRef(), { 'reglages.envMap': sheet.map }); sheet = null; flash('Enregistré'); },
  stats: () => { updateDoc(fRef(), { statsOff: !F.statsOff }); },
  avis: () => { sheet = { t: 'avis', v: '' }; },
  avissend: async () => { const t = (sheet.v || '').trim(); if (!t) return; try { await addDoc(collection(db, 'avis'), { uid: user.uid, text: t.slice(0, 2000), app: 'budget', v: VERSION, date: Date.now() }); sheet = null; flash('Merci !', 'Votre avis a bien été envoyé.'); } catch (e) { flash('Envoi impossible'); } },
  csv: () => exportCSV(),
  wipe: async () => { if (arm !== 'wipe') { arm = 'wipe'; return; } arm = null; try { await wipe(); flash('Données budget supprimées'); } catch (e) { console.error(e); flash('Suppression impossible'); } },
  pin: () => { sheet = { t: 'pin', v: '' }; },
  pinsave: async () => { if (pinHash) { pinHash = ''; ls.set('pb-pin', ''); sheet = null; return flash('Code retiré'); } if (!/^\d{4}$/.test(sheet.v || '')) return flash('4 chiffres, s\'il vous plaît'); pinHash = await sha(sheet.v); ls.set('pb-pin', pinHash); sheet = null; flash('Code activé'); },
  pinkey: async el => { const k = el.dataset.k; pinErr = false; pinBuf = k === 'del' ? pinBuf.slice(0, -1) : (pinBuf + k).slice(0, 4); if (pinBuf.length === 4) { if (await sha(pinBuf) === pinHash) { unlocked = true; afterData(); } else { pinErr = true; } pinBuf = ''; } }
};

document.addEventListener('click', async e => {
  const m = e.target.closest('.mask');
  if (m && discret && !reveal) { reveal = true; clearTimeout(revealT); revealT = setTimeout(() => { reveal = false; render(); }, 8000); render(); return; }
  const el = e.target.closest('[data-act]'); if (!el) return;
  const f = ACT[el.dataset.act]; if (!f) return;
  if (el.tagName === 'BUTTON') e.preventDefault();
  try { await f(el, e); } catch (err) { console.error(err); flash('Oups, une erreur est survenue.'); }
  if (ob && !F) saveOb();
  render();
});
function setPath(obj, path, val) { const ks = path.split('.'); let o = obj; for (const k of ks.slice(0, -1)) o = o[k]; o[ks.at(-1)] = val; }
function update(el, commit) {
  const f = el.dataset?.f; if (!f) return;
  const v = el.type === 'checkbox' ? el.checked : el.value;
  const [root, ...rest] = f.split('.');
  const live = el.type === 'checkbox' || el.tagName === 'SELECT';
  if (root === 'ob') { setPath(ob, rest.join('.'), v); saveOb(); if (live || commit) render(); return; }
  if (root === 'pad') { padS[rest[0]] = v; if (rest[0] === 'date' && commit) render(); return; }
  if (root === 'rec') { sheet.r[rest[0]] = v; if (live) render(); return; }
  if (root === 'quot') { sheet.q[rest[0]] = v; if (commit) render(); return; }
  if (root === 'env') { setPath(sheet.e, rest.join('.'), v); if (commit && rest[0] === 'vc') { sheet.e.vir = inEuro(envProp()) || '0'; render(); } return; }
  if (root === 'sheet') { sheet[rest[0]] = v; if (live) render(); return; }
  if (root === 'q') { filt.q = v; render(); return; }
  form[f] = v;
}
document.addEventListener('input', e => { if (e.target.type !== 'checkbox' && e.target.tagName !== 'SELECT') update(e.target, false); });
document.addEventListener('change', e => update(e.target, true));
document.addEventListener('submit', async e => {
  if (e.target.dataset.form !== 'login') return;
  e.preventDefault(); form.err = ''; form.busy = true; render();
  try {
    if (loginMode === 'up') await createUserWithEmailAndPassword(auth, form.email.trim(), form.pw);
    else await signInWithEmailAndPassword(auth, form.email.trim(), form.pw);
    form.pw = '';
  } catch (err) {
    const c = err.code || '';
    form.err = c.includes('email-already') ? 'Ce compte existe déjà : choisissez « J\'ai un compte ».' : c.includes('weak-password') ? 'Mot de passe trop court (6 caractères au moins).' : c.includes('invalid-email') ? 'Adresse e-mail invalide.' : c.includes('too-many') ? 'Trop d\'essais. Patientez un peu.' : 'E-mail ou mot de passe incorrect.';
  }
  form.busy = false; render();
});
addEventListener('hashchange', () => { route = location.hash.slice(1); render(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && F) render(); });

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
render();
