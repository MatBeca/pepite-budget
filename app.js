// C'est Pépite Épargne (ex-Budget, V1 du 28/11/2026). Appli web installable, même projet Firebase que l'appli enfants.
import { Idiomorph } from './vendor/idiomorph.esm.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, collection, onSnapshot, setDoc, updateDoc, addDoc, deleteDoc, getDocs, getDoc, writeBatch, increment, arrayUnion, arrayRemove, deleteField, query, where } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { firebaseConfig, CONTACT } from './config.js';
import { privacyHTML, PRIVACY_VERSION } from './legal.js';
import { MASC, BODY, MINI, MINI_D } from './mascot.js';
import { LOGO, LOGO_WM } from './logo.js';
import * as B from './budget.js';
import { MATS, matSVG, mystSVG } from './pepites.js';

const VERSION = 'v2.27.1';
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
let view = 'home', sheet = null, toast = null, toastT = null, histTab = 'ops', filt = { env: 'tout', q: '', qui: '' };
let loginMode = 'in', form = { email: '', pw: '', ok: false, err: '', busy: false };
let ob = null, padS = null, arm = null, showCalc = false, calcInit = false, quiDemande = false, focusAll = false, quotAll = false;
const dOuv = new Set();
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
let pendingAdd = params.has('add'), pendingImp = params.has('partage');
document.documentElement.dataset.theme = theme;

// Espaces : chaque compte a son espace perso (privé) et peut appartenir à un foyer commun, rejoint sur invitation.
let espace = null, ESPACES = [], subE = null, subF = null, invitCode = params.get('invit') || ls.get('pb-invit', ''), INVIT = null;
if (params.get('invit')) ls.set('pb-invit', params.get('invit'));
const fid = () => espace || user.uid;
const commun = () => ESPACES.find(e => e.membres.length > 1) || null;
const persoId = () => ESPACES.some(e => e.id === user.uid && e.membres.length > 1) ? user.uid + '_perso' : user.uid;
const enCommun = () => !!F && (F.membres || []).length > 1;
const nomDe = uid => (F?.noms || {})[uid] || (uid === user?.uid ? 'Vous' : 'Votre conjoint');
function ecouterFoyer() {
  if (subF) subF(); subsF.forEach(f => f()); subsF = [];
  F = null; fLoaded = false; OPS = []; RECS = []; opsOk = false; recsOk = false; ob = null;
  subF = onSnapshot(fRef(), s => {
    F = s.exists() ? { id: s.id, ...s.data() } : null; fLoaded = true;
    if (F?.reglages) F.reglages.cycle = 'paie'; // champ hérité de la v1, plus utilisé
    if (F && !subsF.length) listenFoyer();
    if (!F) ob = ob || loadOb() || newOb();
    afterData();
  }, e => {
    // Espace introuvable ou refusé : on n'affiche jamais un écran vide. Son propre espace perso s'ouvre sur l'inscription, un autre renvoie au perso.
    console.error(e); fLoaded = true;
    if (fid() === persoId()) ob = ob || loadOb() || newOb(); else { changerEspace(persoId()); return; }
    render();
  });
}
function changerEspace(id) { espace = id; ls.set('pb-espace-' + user.uid, id); view = 'home'; sheet = null; calcInit = false; ecouterFoyer(); render(); }
const fRef = () => doc(db, 'foyers', fid());
const col = n => collection(db, 'foyers', fid(), n);

/* ---------- Firebase ---------- */
try {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  onAuthStateChanged(auth, u => {
    user = u; authReady = true;
    subs.forEach(f => f()); subsF.forEach(f => f()); subs = []; subsF = []; if (subF) { subF(); subF = null; } ESPACES = []; espace = null;
    F = null; fLoaded = false; OPS = []; RECS = []; KIDS = null; opsOk = false; recsOk = false;
    if (u) {
      subs.push(onSnapshot(doc(db, 'familles', u.uid), s => {
        KIDS = s.exists() ? (s.data().kids || []).map(k => ({ id: k.id, name: k.name || 'Enfant', weekly: Number(k.weekly) || 0, test: !!k.test })).filter(k => k.weekly > 0) : [];
        syncPoche(); render();
      }, () => { KIDS = []; }));
      espace = ls.get('pb-espace-' + u.uid, '') || u.uid;
      subs.push(onSnapshot(query(collection(db, 'foyers'), where('membres', 'array-contains', u.uid)), s => {
        ESPACES = s.docs.map(d => ({ id: d.id, membres: d.data().membres || [], noms: d.data().noms || {} }));
        if (espace !== u.uid && espace !== u.uid + '_perso' && !ESPACES.some(e => e.id === espace)) changerEspace(persoId()); else render();
      }, e => console.error(e)));
      ecouterFoyer();
      if (invitCode) lireInvit();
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
const curMois = () => ({ start: B.debutMois(today()), next: B.moisSuivant(today()) });
const inscrit = () => B.key(new Date(F.creeLe || Date.now()));
const JOUR_DEPART = 7;
const departDe = k => B.parse(k).getDate() <= JOUR_DEPART ? B.debutMois(k) : B.moisSuivant(k);
const debutSuivi = () => F.reglages.depart || departDe(inscrit());
const enRodage = () => today() < debutSuivi();
const moyDispo = () => { const d = debutSuivi(); return B.moisSuivant(d.endsWith('-01') ? d : B.moisSuivant(d)); };
const deMois = (k, an) => { const n = nomMois(k, an); return /^[aeiouéèh]/i.test(n) ? `d'${n}` : `de ${n}`; };
const nomMois = (k, an) => { const d = B.parse(k); return MOIS[d.getMonth()] + (an ? ' ' + d.getFullYear() : ''); };
const paieRec = () => RECS.find(r => r.estPaie && r.actif !== false);
// Une opération régulière est automatique (prélèvement, virement) sauf si on a choisi de la valider à la main.
// Par défaut, l'argent de poche se valide à la main : on le donne souvent soi-même.
const estPoche = r => r.categorie === 'enfants' && /poche/i.test(r.libelle || '');
const isAuto = r => r.manuel != null ? !r.manuel : !estPoche(r);
// Quotidien réellement dépensé (hors prélèvements) : moyenne des mois complets, null avant le premier.
function vieMesuree() {
  if (!F) return null;
  const cs = moisComplets(3);
  if (!cs.length) return null;
  const tot = cs.reduce((t, c) => t + OPS.filter(o => o.date >= c.start && o.date < c.next && o.sens === 'sortie' && B.estNotee(o)).reduce((x, o) => x + o.montant, 0), 0);
  return Math.round(tot / cs.length);
}
/* Le plan : revenus − ce qui part tout seul − épargne = quotidien. */
const prelMois = () => RECS.filter(r => r.sens === 'sortie' && r.actif !== false && !B.estEpargne(r)).reduce((x, r) => x + B.mensuel(r), 0);
// Prélèvements comptés dans le quotidien d'un mois : équivalent mensuel, sauf les charges trimestrielles ou annuelles
// toujours comptées le mois où elles tombent : le mois chargé se lisse avec l'épargne (carte « Mois chargé »), pas en cachant le trou.
const enBloc = r => ['trimestrielle', 'annuelle'].includes(r.frequence);
const prelDuMois = m => RECS.filter(r => r.sens === 'sortie' && r.actif !== false && !B.estEpargne(r)).reduce((x, r) => x + (enBloc(r) ? B.occurrences(r, m.start, m.next).length * r.montant : B.mensuel(r)), 0);
// Charges payées à un autre montant que prévu (« modifier » dans À cocher) : la différence revient au quotidien du mois.
const ecartsPrel = m => OPS.reduce((x, o) => { if (!o.recurrenceId || o.sens !== 'sortie' || o.date < m.start || o.date >= m.next) return x; const r = RECS.find(y => y.id === o.recurrenceId); return r && !B.estEpargne(r) ? x + r.montant - o.montant : x; }, 0);
// Ce qui change ce mois-ci par rapport à un mois habituel : charges trimestrielles ou annuelles qui tombent (ou pas), montants réels différents.
function chargesDuMois(m) {
  const bloc = RECS.filter(r => r.sens === 'sortie' && r.actif !== false && !B.estEpargne(r) && enBloc(r));
  const tombe = bloc.filter(r => B.occurrences(r, m.start, m.next).length);
  return { delta: prelDuMois(m) - prelMois(), tombe, bloc, ecart: ecartsPrel(m) };
}
function chargesNote(m) {
  const { delta, tombe, bloc, ecart } = chargesDuMois(m), L = [], Ls = lissages()[m.start];
  const ratt = Object.entries(lissages()).find(([, x]) => x.choix !== 'serrer' && (x.rattrapage || []).includes(m.start));
  const mc = delta > 0 ? moisCharge(m) : null, dn = mc ? mc.delta : delta;
  if (delta > 0 && Ls) L.push(Ls.choix === 'serrer' ? `📅 Mois chargé : ${eu(dn, true)} de charges de plus que la moyenne, absorbés par votre quotidien.` : `📅 Mois chargé : ${eu(dn, true)} de charges de plus que la moyenne, compensés par ${eu(Ls.montant, true)} ${Ls.choix === 'precaution' ? 'pris sur votre épargne de précaution' : 'mis de côté en moins'}. Rattrapage : +${eu(Ls.par, true)} en ${listeMois(Ls.rattrapage)}.`);
  else if (ratt) L.push(`📅 Rattrapage ${deMois(ratt[0])} : ${eu(ratt[1].par, true)} de plus à mettre de côté ce mois-ci${delta < 0 ? ', compensés par l\'absence de charges trimestrielles' : ''}.`);
  else if (delta < 0 && bloc.length) L.push(`📅 Pas de ${bloc.length > 1 ? 'charges trimestrielles ou annuelles' : esc(bloc[0].libelle)} ce mois-ci : ${eu(-delta, true)} de plus qu'un mois habituel. Pensez au prochain appel.`);
  if (ecart && !mc) L.push(`🧾 Charges payées ${ecart > 0 ? 'moins' : 'plus'} cher que prévu : ${ecart > 0 ? '+' : '−'}${eu(Math.abs(ecart), true)}.`);
  return L;
}
// Mois chargé : des charges trimestrielles ou annuelles tombent d'un coup. La personne choisit comment absorber le trou :
// lisser avec l'épargne du mois (on met moins de côté, on rattrape les mois suivants), puiser dans la précaution, ou serrer le quotidien.
const lissages = () => F.lissages || {};
function ajustEp(m) {
  let x = 0;
  for (const [k, L] of Object.entries(lissages())) { if (L.choix === 'serrer') continue; if (k === m.start) x -= L.montant; if ((L.rattrapage || []).includes(m.start)) x += L.par; }
  return x;
}
const moisDe = k => ({ start: k, next: B.moisSuivant(k) });
function moisCharge(m) {
  const cd = chargesDuMois(m); if (cd.delta <= 0 || !cd.tombe.length) return null;
  // Montant réellement payé quand l'échéance est déjà cochée (« modifier ») : le trou se calcule sur le vrai montant.
  const paye = r => { const o = OPS.find(x => x.recurrenceId === r.id && x.date >= m.start && x.date < m.next); return o ? o.montant : null; };
  const tombe = cd.tombe.map(r => ({ r, prevu: r.montant, paye: paye(r), d: B.occurrences(r, m.start, m.next)[0] }));
  const total = tombe.reduce((x, t) => x + (t.paye ?? t.prevu), 0), moy = cd.tombe.reduce((x, r) => x + B.mensuel(r), 0);
  const delta = cd.delta - tombe.reduce((x, t) => x + (t.paye != null ? t.prevu - t.paye : 0), 0); if (delta <= 0) return null;
  const n = Math.min(...cd.tombe.map(r => r.frequence === 'annuelle' ? 11 : 2));
  const suite = []; let k = m.start; for (let i = 0; i < n; i++) { k = B.moisSuivant(k); suite.push(k); }
  const epM = Math.max(0, epBilan(m).compte), prec = epargne();
  const choix = epM > 0 ? 'epargne' : prec > 0 ? 'precaution' : null, a = choix === 'epargne' ? Math.min(delta, epM) : choix === 'precaution' ? Math.min(delta, prec) : 0;
  return { m, delta, tombe, total, moy, suite, choix, a, par: suite.length ? Math.ceil(a / suite.length / 100) * 100 : 0 };
}
const listeMois = ks => { const L = ks.map(k => nomMois(k)); return L.length > 1 ? `${L.slice(0, -1).join(', ')} et ${L.at(-1)}` : L[0] || ''; };
function moisChargeCard() {
  const t = today(), cur = B.debutMois(t), nx = B.moisSuivant(cur);
  const cand = [cur, ...(B.parse(t).getDate() >= 20 ? [nx] : [])].filter(k => k >= debutSuivi() && !lissages()[k]).map(k => moisCharge(moisDe(k))).find(Boolean);
  if (!cand) return '';
  const { m, delta, tombe, total, moy, suite, choix, a, par } = cand, nm = nomMois(m.start), q = calcDe(m, B.addDays(m.next, -1)).budget;
  const opt = (c, titre, sous, conseil) => `<button class="opt-c" data-act="lisse" data-k="${m.start}" data-c="${c}"><b>${titre}${conseil ? ' <span class="tag">conseillé</span>' : ''}</b><small>${sous}</small></button>`;
  return `<section class="card charge"><h3>📅 ${m.start === cur ? 'Mois chargé' : `${cap(nm)} sera chargé`}</h3><p>${tombe.length > 1 ? 'Tombent' : 'Tombe'} en ${nm} : ${tombe.map(t => `« ${esc(t.r.libelle)} » (${t.paye != null ? `${eu(t.paye, true)} payés` : eu(t.prevu, true)}, le ${B.parse(t.d).getDate() === 1 ? '1er' : B.parse(t.d).getDate()})`).join(' et ')}${tombe.length > 1 ? `, soit ${eu(total, true)}` : ''}. Votre plan compte ces charges ${eu(moy, true)} par mois en moyenne : ce mois-ci, il manque donc <b>${eu(delta, true)}</b>. Sans rien changer, votre quotidien ${deMois(m.start)} passe de ${eu(q + delta, true)} à ${q < 0 ? `moins ${eu(-q, true)}` : eu(q, true)}.</p><p class="small"><b>Comment voulez-vous absorber ce trou ?</b></p>
${choix === 'epargne' ? opt('epargne', 'Lisser avec mon épargne', `Mettre ${eu(a, true)} de moins de côté en ${nm}, puis les rattraper : +${eu(par, true)} par mois en ${listeMois(suite)}. ${a < delta ? `Votre quotidien ne baisse plus que de ${eu(delta - a, true)}.` : 'Votre quotidien reste normal.'}`, true) : ''}
${choix === 'precaution' ? opt('precaution', 'Prendre sur mon épargne de précaution', `${eu(a, true)} pris sur votre coussin, reconstitué ensuite : +${eu(par, true)} par mois en ${listeMois(suite)}.`, true) : ''}
${q < 0 ? '' : opt('serrer', 'Serrer mon quotidien', `Votre quotidien ${deMois(m.start)} : ${eu(q, true)} au lieu de ${eu(q + delta, true)}. ${suite.length ? `Les mois suivants seront plus légers.` : ''}`, !choix)}${q < 0 && !choix ? '<p class="warn small">Ce mois-ci, votre quotidien ne suffit pas : revoyez ce que vous mettez de côté dans Mon plan.</p>' : ''}</section>`;
}
// Prélèvements réellement passés sur le compte un mois donné (une charge trimestrielle tombe d'un coup) : pour la vérification avec le compte.
const prelReels = m => RECS.filter(r => r.sens === 'sortie' && r.actif !== false && !B.estEpargne(r)).reduce((x, r) => x + B.occurrences(r, m.start, m.next).length * r.montant, 0);
// Épargne et placements : des lignes, automatiques ou à cocher, chacune dans une famille.
const lignesEp = () => RECS.filter(r => B.estEpargne(r) && r.actif !== false);
const lignesProv = () => lignesEp().filter(r => r.categorie === 'provision');
const cagnotte = rid => ((F.provisions || {})[rid] || 0);
const epPlan = () => lignesEp().reduce((x, r) => x + B.mensuel(r), 0);
// Sur un mois : prévu, réellement fait (automatique ou coché), et montant qui compte dans le plan.
function epBilan(m) {
  let prevu = 0, fait = 0, aCocher = 0, compte = 0;
  for (const r of lignesEp()) {
    if (isAuto(r)) { const v = B.mensuel(r); prevu += v; fait += v; compte += v; continue; }
    for (const d of B.occurrences(r, m.start, m.next)) {
      prevu += r.montant; const o = OPS.find(f => f.recurrenceId === r.id && f.occ === d);
      if (o) { fait += o.montant; compte += o.montant; } else { aCocher++; compte += r.montant; }
    }
  }
  return { prevu, fait, aCocher, compte };
}
const epOk = m => { const b = epBilan(m); return b.prevu > 0 && b.aCocher === 0 && b.fait >= b.prevu; };
const FAMCOL = { provision: '#f08c5a', livret: '#13a05a', assurancevie: '#2f6feb', bourse: '#7b5cd6', per: '#c98a00', immolocatif: '#e07a3f', immoenligne: '#d4537e', crypto: '#f5b323', epenfants: '#3fb8c9', placement: '#9a94b0' };
const catsRevenus = () => [...new Set(RECS.filter(r => r.sens === 'entree').map(r => r.categorie))];
const epCoches = () => OPS.filter(o => o.recurrenceId && o.montant > 0 && RECS.some(r => r.id === o.recurrenceId && B.estEpargne(r)));
function epSerie() {
  let m = moisComplets(1)[0], n = 0;
  const cur = curMois(); if (epOk(cur)) n++;
  while (m && m.start >= B.debutMois(debutSuivi()) && epOk(m)) { n++; m = { start: B.moisPrecedent(m.start), next: m.start }; }
  return n;
}
const calcDe = (m, jour) => B.chiffreDuMois({ rev: B.revenusMensuels(RECS), prel: prelDuMois(m) - ecartsPrel(m), epargne: epBilan(m).compte + ajustEp(m), ops: OPS, today: jour, depuis: debutSuivi(), catsRevenus: catsRevenus() });
const calc = () => calcDe(curMois(), today());
// Bilan d'un mois terminé, comme s'il était le dernier jour du mois.
const bilanMois = m => calcDe(m, B.addDays(m.next, -1));
const points = () => F.points || {};
// Dépenses essentielles d'un mois : charges hors plaisir et quotidien essentiel (sans l'épargne).
const besoin = () => { const t = diagIn(); return t.prelEss + t.quotEss; };
const epargne = () => F.epargne || 0;

/* ---------- l'escalier ---------- */
function marches() {
  const E = F.escalier || {}, bm = besoin(), ep = epargne(), nMois = F.reglages.moisCoussin || 3;
  const objM2 = bm, objM3 = bm * nMois;
  const serie = B.serieMax(OPS, F.jours0 || []);
  const M = [
    { n: 1, titre: 'Y voir clair', but: 'Savoir où passe votre argent.', actions: [
      { id: 'revenus', t: 'Renseigner ce qui rentre', auto: RECS.some(r => r.sens === 'entree') },
      { id: 'charges', t: 'Renseigner ce qui part tout seul', auto: RECS.some(r => r.sens === 'sortie') },
      { id: 'quot', t: 'Estimer votre quotidien, poste par poste', auto: Object.keys(F.reglages.budgetsCat || {}).length > 0 },
      { id: 'objectif', t: 'Lire votre diagnostic', auto: !!ls.get('pb-santevu', '') },
      { id: 'sept', t: 'Noter vos dépenses 7 jours d\'affilée (un jour sans dépense compte, s\'il est déclaré)', auto: serie >= 7, prog: `${Math.min(serie, 7)} / 7` },
      { id: 'abos', t: 'Faire le tour de vos abonnements', manual: 'abos' }
    ] },
    { n: 2, titre: 'Un mois d\'avance', but: `Mettre de côté un mois de dépenses essentielles, soit ${eu(objM2, true)}, pour ne plus dépendre du découvert.`, obj: objM2, actions: [
      { id: 'auto', t: 'Mettre de côté chaque mois, automatiquement ou en cochant « C\'est fait »', auto: epCoches().length > 0 || lignesEp().some(isAuto) },
      { id: 'noneg', t: 'Finir un mois avec le compte dans le vert', auto: Object.values(points()).some(x => x.vert === true) },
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
// Défis mis en pause (décision du 1er décembre 2026 : ils alourdissaient l'appli). Les données restent ; il suffit de repasser à true.
const DEFIS = false;
const PEPS = [
  ['Débuts', [
    ['premiere', 'paie1', 'Premier pas', 'Noter une première dépense'],
    ['plan', 'tout', 'Plan prêt', 'Renseigner ce qui rentre, ce qui part tout seul et son quotidien'],
    ['objectif', 'proj2', 'Moitié au vert', 'Avoir au moins la moitié des indicateurs de son diagnostic au vert'],
    ['guide', 'cinq', 'Mode d\'emploi', 'Suivre la visite guidée jusqu\'au bout'],
    ['calcul', 'de10', 'Tout compris', 'Afficher le détail de ce qu\'il vous reste'],
    ['installe', 'six', 'À portée de main', 'Installer l\'appli sur l\'écran d\'accueil']]],
  ['Habitudes', [
    ['zero', 'chance', 'Zéro dépense', 'Déclarer une journée sans aucune dépense'],
    ['z5', 'bonus10', 'Cinq jours sobres', 'Déclarer 5 journées sans dépense'],
    ['z20', 'bonus25', 'Vingt jours sobres', 'Déclarer 20 journées sans dépense'],
    ['sept', 's3', 'Une semaine', 'Noter ses dépenses 7 jours d\'affilée'],
    ['quatorze', 's5', 'Deux semaines', 'Noter ses dépenses 14 jours d\'affilée'],
    ['trente', 's10', 'Un mois entier', 'Noter ses dépenses 30 jours d\'affilée'],
    ['s60', 's104', 'Deux mois', 'Noter ses dépenses 60 jours d\'affilée'],
    ['s100', 'p75', 'Cent jours', 'Noter ses dépenses 100 jours d\'affilée'],
    ['cent', 'p10', 'Cent', 'Noter 100 dépenses'],
    ['n500', 'p100', 'Cinq cents', 'Noter 500 dépenses'],
    ['n1000', 'p200', 'Mille', 'Noter 1 000 dépenses']]],
  ['Épargne du mois', [
    ['rit1', 'gain1', 'Payé en premier', 'Mettre de côté pour la première fois'],
    ['ritep', 'cap2', 'Objectif tenu', 'Mettre de côté tout ce qui était prévu sur un mois'],
    ['auto', 'recu5', 'Pilote automatique', 'Avoir une épargne versée automatiquement'],
    ['rit3', 's15', 'Trois mois', '3 mois d\'affilée avec l\'épargne faite'],
    ['rit6', 's26', 'Six mois', '6 mois d\'affilée avec l\'épargne faite'],
    ['rit12', 's52', 'Une année', '12 mois d\'affilée avec l\'épargne faite'],
    ['rit24', 's39', 'Deux ans', '24 mois d\'affilée avec l\'épargne faite']]],
  ['Mes placements', [
    ['precaution', 'cap6', 'Filet de sécurité', 'Prévoir une épargne de précaution chaque mois'],
    ['placement1', 'bourse', 'Premier placement', 'Ajouter une ligne de placement à son plan'],
    ['diversif', 'cap3', 'Panier varié', 'Avoir des placements dans 3 familles différentes'],
    ['petit', 'gain10', 'Petit épargnant', 'Mettre de côté 10 % de ses revenus dans son plan'],
    ['moyen', 'gain25', 'Épargnant moyen', 'Mettre de côté 20 % de ses revenus dans son plan'],
    ['gros', 'gain50', 'Gros épargnant', 'Mettre de côté 30 % de ses revenus dans son plan']]],
  ['Budget tenu', [
    ['point1', 'recu10', 'Premier point', 'Faire son premier point du mois'],
    ['noneg', 'calme', 'Dans le vert', 'Finir un mois avec le compte dans le vert'],
    ['vert3', 'cap7', 'Toujours dans le vert', '3 points du mois d\'affilée avec le compte dans le vert'],
    ['plaisir', 'bonus1', 'Plaisir maîtrisé', 'Finir un mois avec les sorties, loisirs et achats dans leur budget'],
    ['precis', 'style', 'Pile dans le plan', 'Finir un mois à 5 % près du quotidien prévu'],
    ['sobre', 'de50', 'Mois sobre', 'Finir un mois avec au moins 10 % du quotidien non dépensé'],
    ['trois', 'trois', 'Trois mois', '3 mois d\'affilée sans dépasser le quotidien prévu'],
    ['six', 'cap8', 'Six mois', '6 mois d\'affilée sans dépasser le quotidien prévu'],
    ['ajuste', 'de25', 'Au plus juste', 'Ajuster ses budgets au point du mois'],
    ['bonus', 'gain100', 'Rien ne se perd', 'Mettre de côté ce qui restait en fin de mois'],
    ['recal4', 'recu1', 'Bien calé', 'Faire 4 points du mois'],
    ['point12', 'recu20', 'Une année de points', 'Faire 12 points du mois'],
    ['abos', 'savant', 'Grand ménage', 'Faire le tour de ses abonnements']]],
  ['Défis', [
    ['defi1', 'g_course1', 'Premier défi', 'Réussir un premier défi'],
    ['defi3', 'g_course3', 'Trois défis', 'Réussir 3 défis'],
    ['defi6', 'g_marathon', 'Marathonien', 'Réussir 6 défis'],
    ['gamelle', 'g_pan1', 'La gamelle', 'Réussir un défi sur les repas du midi'],
    ['astuce5', 'g_kilo1', 'Astucieux', 'Appliquer 5 astuces'],
    ['geste1', 'gain1', 'Premier geste', 'Noter un premier « J\'ai tenu bon »'],
    ['geste5', 'gain10', 'Cinq gestes', 'Noter 5 gestes'],
    ['geste10', 'p25', 'Dix gestes', 'Noter 10 gestes'],
    ['dgain100', 'bonus100', 'Cent euros', 'Économiser 100 € grâce aux défis'],
    ['dgain500', 'g_p50', 'Cinq cents euros', 'Économiser 500 € grâce aux défis'],
    ['dgain1000', 'g_p100', 'Mille euros', 'Économiser 1 000 € grâce aux défis']]],
  ['L\'escalier', [
    ['m1', 'lecon1', 'Y voir clair', 'Franchir la marche 1'],
    ['m2', 'projet0', 'Un mois d\'avance', 'Franchir la marche 2'],
    ['m3', 's78', 'Le coussin', 'Franchir la marche 3']]],
  ['Épargne de précaution', [
    ['ep1000', 'de1', 'Mille', 'Avoir 1 000 € d\'épargne disponible'],
    ['ep1m', 'cap', 'Un mois de côté', 'Un mois de dépenses essentielles de côté'],
    ['ep3m', 'p25', 'Trois mois', 'Trois mois de dépenses essentielles de côté'],
    ['ep5000', 'cap4', 'Cinq mille', 'Avoir 5 000 € d\'épargne disponible'],
    ['ep6m', 'p50', 'Six mois', 'Six mois de dépenses essentielles de côté'],
    ['ep10000', 'cap5', 'Dix mille', 'Avoir 10 000 € d\'épargne disponible'],
    ['ep20000', 'p150', 'Vingt mille', 'Avoir 20 000 € d\'épargne disponible']]],
  ['Diagnostic', [
    ['sante', 'de100', 'Bilan fait', 'Ouvrir son diagnostic'],
    ['endet', 'proj5', 'Sous la barre', 'Un taux d\'endettement sous 30 %'],
    ['vert5', 'proj3', 'Tout au vert', 'Tous les indicateurs de son diagnostic au vert']]],
  ['Savoir et famille', [
    ['fiche', 'lecon3', 'Bien informé', 'Lire la fiche sur l\'épargne de précaution'],
    ['familles', 'bonus50', 'Curieux', 'Lire la fiche des familles de placement'],
    ['poche', 'projet', 'En famille', 'Relier l\'argent de poche à l\'appli C\'est Pépite'],
    ['collec', 'collec', 'Collectionneur', 'Gagner 20 pépites'],
    ['collec40', 'collec40', 'Grand collectionneur', 'Gagner 40 pépites'],
    ['legende', 'legende', 'Légende', 'Gagner 60 pépites']]]
];
if (!DEFIS) PEPS.splice(PEPS.findIndex(g => g[0] === 'Défis'), 1);
const PEP = Object.fromEntries(PEPS.flatMap(([, l]) => l.map(([id, mat, t, c]) => [id, { id, mat, t, c }])));
const pepSVG = (id, cls = 'pep') => `<svg class="${cls}" viewBox="2 8 60 52" aria-hidden="true">${matSVG(MATS[PEP[id].mat])}</svg>`;
const mystPep = (cls = 'pep') => `<svg class="${cls}" viewBox="2 8 60 52" aria-hidden="true">${mystSVG()}</svg>`;
function pepCheck() {
  const E = F.escalier || {}, M = marches(), bm = besoin(), ep = epargne();
  const manual = OPS.filter(o => o.sens === 'sortie' && B.estNotee(o));
  const serie = B.serieMax(OPS, F.jours0 || []), es = epSerie(), faits = epCoches();
  const done = moisComplets(12).map(m => ({ m, b: bilanMois(m) }));
  const PL = VIECATS.filter(k => B.CATS[k].env === 'plaisir'), budPl = PL.reduce((x, k) => x + ((F.reglages.budgetsCat || {})[k] || 0), 0);
  const depPl = m => manual.filter(o => o.date >= m.start && o.date < m.next && PL.includes(o.categorie)).reduce((x, o) => x + o.montant, 0);
  const c = {
    zero: (F.jours0 || []).length >= 1, premiere: manual.length >= 1, sept: serie >= 7, quatorze: serie >= 14, trente: serie >= 30, cent: manual.length >= 100,
    rit1: faits.length >= 1 || es >= 1, ritep: es >= 1, rit3: es >= 3, rit6: es >= 6, rit12: es >= 12,
    noneg: Object.values(points()).some(x => x.vert === true), plaisir: budPl > 0 && done.some(x => depPl(x.m) <= budPl),
    trois: done.length >= 3 && done.slice(0, 3).every(x => x.b.reste >= 0), recal4: Object.values(points()).filter(x => x.fait).length >= 4,
    precis: done.some(x => x.b.budget > 0 && Math.abs(x.b.reste) <= x.b.budget * 0.05),
    abos: !!((E.m1 || {}).actions || {}).abos,
    m1: !!M[0].ok, m2: !!M[1].ok, m3: !!M[2].ok,
    ep1000: ep >= 100000, ep5000: ep >= 500000, ep10000: ep >= 1000000,
    ep1m: bm > 0 && ep >= bm, ep3m: bm > 0 && ep >= bm * 3, ep6m: bm > 0 && ep >= bm * 6,
    fiche: !!((E.m3 || {}).actions || {}).fiche, poche: RECS.some(r => r.lienPepite), installe: standalone()
  };
  const L = lignesEp(), plac = L.filter(r => !B.FAMILLES[r.categorie].precaution && !B.FAMILLES[r.categorie].provision), rev = B.revenusMensuels(RECS), epm = epPlan() - lignesProv().reduce((x, r) => x + B.mensuel(r), 0);
  const pts = Object.entries(points()).sort(), faitsP = pts.filter(([, x]) => x.fait), sd = avisData().x.filter(i => i.niv), j0 = (F.jours0 || []).length;
  Object.assign(c, {
    plan: RECS.some(r => r.sens === 'entree') && RECS.some(r => r.sens === 'sortie' && !B.estEpargne(r)) && Object.keys(F.reglages.budgetsCat || {}).length > 0,
    objectif: sd.filter(i => i.niv === 'vert').length * 2 >= sd.length, guide: ls.get('pb-guide6', '') === '1', calcul: !!ls.get('pb-calcvu', ''),
    z5: j0 >= 5, z20: j0 >= 20, s60: serie >= 60, s100: serie >= 100, n500: manual.length >= 500, n1000: manual.length >= 1000,
    auto: L.some(isAuto), rit24: es >= 24,
    precaution: L.some(r => B.FAMILLES[r.categorie].precaution), placement1: plac.length > 0, diversif: new Set(plac.map(r => r.categorie)).size >= 3,
    petit: rev > 0 && epm >= rev * 0.1, moyen: rev > 0 && epm >= rev * 0.2, gros: rev > 0 && epm >= rev * 0.3,
    point1: faitsP.length >= 1, point12: faitsP.length >= 12, vert3: pts.length >= 3 && pts.slice(-3).every(([, x]) => x.vert === true),
    sobre: done.some(x => x.b.budget > 0 && x.b.reste >= x.b.budget * 0.1), six: done.length >= 6 && done.slice(0, 6).every(x => x.b.reste >= 0),
    ajuste: pts.some(([, x]) => x.ajuste), bonus: pts.some(([, x]) => x.bonus),
    sante: !!ls.get('pb-santevu', ''), endet: sd.some(i => i.id === 'endettement' && i.v != null && i.v < 30), vert5: sd.length > 0 && sd.every(i => i.niv === 'vert'),
    ep20000: ep >= 2000000, familles: !!ls.get('pb-famvu', '')
  });
  { const Ds = tousDefis(), ok = Ds.filter(D => D.statut === 'reussi'), g = gainsDefis(), na = Ds.reduce((t, D) => t + Object.values(D.astuces || {}).filter(v => v === 'ok').length, 0);
    Object.assign(c, { defi1: ok.length >= 1, defi3: ok.length >= 3, defi6: ok.length >= 6, gamelle: ok.some(D => D.cat === 'midi'), astuce5: na >= 5, dgain100: g >= 10000, dgain500: g >= 50000, dgain1000: g >= 100000 }); }
  { const G = tousGestes(); Object.assign(c, { geste1: G.length >= 1, geste5: G.length >= 5, geste10: G.length >= 10 }); }
  const have = { ...(F.pepites || {}) };
  const n = Object.keys(PEP).filter(id => have[id] || c[id]).length;
  c.collec = n >= 20; c.collec40 = n >= 40; c.legende = n >= 60;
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

function afterData() {
  if (F && pendingAdd && unlocked) { pendingAdd = false; openPad({ via: 'raccourci' }); history.replaceState(null, '', location.pathname + location.hash); }
  if (F && pendingImp && unlocked && opsOk && recsOk) { pendingImp = false; history.replaceState(null, '', location.pathname + location.hash); importPartage(); }
  if (F && F.profil && ('texte' in F.profil || 'vus' in F.profil || 'refus' in F.profil)) updateDoc(fRef(), { 'profil.texte': deleteField(), 'profil.vus': deleteField(), 'profil.refus': deleteField() }).catch(() => {});
  if (F && !calcInit) { calcInit = true;  }
  if (F && opsOk && recsOk) { migrerEpargne(); migrerDefis(); maybeGuide(); syncEscalier(); syncPepites(); showPepites(); }
  render();
}

/* ---------- premier lancement ---------- */
const CHARGES = [
  { k: 'logement', l: 'Loyer ou crédit de votre résidence principale', cat: 'logement', j: 1 },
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
  { k: 'poche', l: 'Argent de poche (total par mois)', cat: 'enfants', j: 5, kid: true }
];
const ABOS = ['Streaming vidéo', 'Musique', 'Amazon Prime', 'Stockage en ligne', 'Assistant IA', 'Presse', 'Salle de sport', 'Box TV', 'Jeux vidéo', 'Applis', 'Dons mensuels'];
const RCATS = ['loyers', 'allocations', 'salaire', 'autre'];
const XCATS = ['logement', 'immolocatif', 'remboursement', 'energie', 'assurances', 'transport', 'enfants', 'sante', 'telecom', 'abonnements', 'impots', 'divers'];
function newOb() {
  return { pf: pfVide(), step: 0, paie: '', jour: '5', paie2: '', jour2: '5', ch: Object.fromEntries(CHARGES.map(c => [c.k, { on: false, m: '', j: String(c.j) }])), extra: [], rin: [], pl: [], kids: false, vc: {}, ep: '', rep: null, vir: null, ok: false, err: '' };
}
// Le brouillon du premier lancement est gardé sur le téléphone : une mise à jour ou un rechargement ne l'efface pas.
const obKey = () => 'pb-ob-' + (user ? fid() : '');
function saveOb() { if (ob && user) ls.set(obKey(), JSON.stringify({ ...ob, err: '' })); }
function loadOb() { try { const o = JSON.parse(ls.get(obKey(), '') || 'null'); return o && o.ch ? { ...newOb(), ...o, ch: { ...newOb().ch, ...o.ch }, extra: o.extra || [], rin: o.rin || [], pl: o.pl || [], vc: o.vc || {} } : null; } catch (e) { return null; } }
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

async function finishOb() {
  const rep = ob.rep || obDefaultRep();
  const jour = Math.min(31, Math.max(1, parseInt(ob.jour, 10) || 5));
  if (!ob.ok) { ob.err = 'Merci d\'accepter la politique de confidentialité pour continuer.'; return render(); }
  const now = Date.now(), b = writeBatch(db);
  b.set(fRef(), {
    membres: [user.uid], familleEnfants: '', creeLe: now, version: VERSION,
    consentement: { date: now, version: PRIVACY_VERSION },
    reglages: { jourPaie: jour, cycle: 'paie', repartition: rep, moisCoussin: 3, virement: 0, epV2: true, vieCourante: vcTotal(ob.vc), budgetsCat: vcToCents(ob.vc), envMap: {}, pocheExclus: pocheExclus(), ...(ob.lg ? { logement: ob.lg } : {}) },
    ancrage: { solde: 0, ts: now },
    epargne: parseEuro(ob.ep) || 0, escalier: {}, statsOff: false,
    ...(B.profilVide(ob.pf) ? {} : { profil: pfPropre(ob.pf, now) })
  });
  const add = r => b.set(doc(col('recurrences')), { actif: true, frequence: 'mensuelle', creeLe: now, ...r });
  if (parseEuro(ob.paie)) add({ libelle: 'Salaire', sens: 'entree', montant: parseEuro(ob.paie), categorie: 'salaire', jour, estPaie: true });
  if (parseEuro(ob.paie2)) add({ libelle: 'Second revenu', sens: 'entree', montant: parseEuro(ob.paie2), categorie: 'salaire', jour: Math.min(31, Math.max(1, parseInt(ob.jour2, 10) || jour)), estPaie: false });
  for (const x of ob.rin || []) if (parseEuro(x.m)) add({ libelle: (x.l || '').trim() || B.CATS_IN[x.cat]?.label || 'Revenu', sens: 'entree', montant: parseEuro(x.m), categorie: x.cat || 'autre', jour: Math.min(31, Math.max(1, parseInt(x.j, 10) || 1)), estPaie: false });
  for (const c of CHARGES) { const v = ob.ch[c.k]; if (c.kid && !ob.kids) continue;
    if (c.k === 'poche' && KIDS?.length) { if (v.on && pocheMois()) add({ libelle: 'Argent de poche (C\'est Pépite)', sens: 'sortie', montant: pocheMois(), categorie: 'enfants', jour: Math.min(31, Math.max(1, parseInt(v.j, 10) || jour)), lienPepite: true }); continue; }
    if (v.on && parseEuro(v.m)) add({ libelle: c.l.replace(/ \(.*\)$/, ''), sens: 'sortie', montant: parseEuro(v.m), categorie: c.cat, jour: Math.min(31, Math.max(1, parseInt(v.j, 10) || c.j)) }); }
  const jx = j => Math.min(31, Math.max(1, parseInt(j, 10) || jour));
  for (const x of ob.pl) if (parseEuro(x.m)) add({ libelle: (x.l || '').trim() || B.CATS[x.cat]?.label || 'Épargne', sens: 'sortie', montant: parseEuro(x.m), categorie: x.cat || 'placement', jour: jx(x.j), manuel: !x.auto });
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
  openPad({ defi: op.defi || null, buf: inEuro(op.montant), sens: op.sens === 'entree' ? 'entree' : op.sens === 'epargne' ? 'sortie' : 'sortie', date: op.date, note: op.note || '', editId: op.id, cat: op.sens === 'epargne' ? 'epargne' : op.categorie, env: op.env || null, prov: op.provision || null });
}
// D'où sort l'argent d'une dépense hors quotidien : une provision, ou l'épargne de précaution (pour un imprévu).
const fondsPath = k => k === 'precaution' ? 'epargne' : `provisions.${k}`;
const fondsLbl = k => k === 'precaution' ? 'votre épargne de précaution' : `« ${esc(RECS.find(r => r.id === k)?.libelle || 'une provision')} »`;
async function savePad(cat) {
  const m = B.toCents(padS.buf);
  if (!m) { flash('Indiquez d\'abord un montant.'); return; }
  const sens = cat === 'epargne' ? 'epargne' : padS.sens;
  const prov = sens === 'sortie' && padS.prov && (padS.prov === 'precaution' || RECS.some(r => r.id === padS.prov)) ? padS.prov : null;
  const data = { sens, montant: m, categorie: cat, date: padS.date, note: padS.note.trim().slice(0, 140), provision: prov, defi: sens === 'sortie' && padS.defi ? padS.defi : null, env: sens === 'sortie' && padS.env && padS.env !== (envMap()[cat] || (B.CATS[cat] || {}).env) ? padS.env : null };
  const lbl = cat === 'epargne' ? B.CAT_EPARGNE.label : (B.CATS[cat] || B.CATS_IN[cat] || {}).label || cat;
  try {
    if (padS.editId) {
      const old = OPS.find(o => o.id === padS.editId);
      await updateDoc(doc(col('operations'), padS.editId), data);
      { const net = {}; if (old?.provision) net[old.provision] = (net[old.provision] || 0) + old.montant; if (prov) net[prov] = (net[prov] || 0) - m; const up = Object.fromEntries(Object.entries(net).filter(([, v]) => v).map(([k, v]) => [fondsPath(k), increment(v)])); if (Object.keys(up).length) await updateDoc(fRef(), up); }
      if (old && old.sens === 'epargne' && sens !== 'epargne') updateDoc(fRef(), { epargne: increment(-old.montant) });
      else if (old && sens === 'epargne') updateDoc(fRef(), { epargne: increment(m - (old.sens === 'epargne' ? old.montant : 0)) });
      sheet = null; flash('Modifié');
    } else {
      const ref = await addDoc(col('operations'), { ...data, auteur: user.uid, creeLe: Date.now(), via: padS.via });
      if (sens === 'epargne') updateDoc(fRef(), { epargne: increment(m) });
      if (prov) updateDoc(fRef(), { [fondsPath(prov)]: increment(-m) });
      usage('saisies', padS.via === 'raccourci' ? { raccourci: increment(1) } : {});
      sheet = null;
      flash(`${lbl} · ${eu(m)}`, prov ? `Payé avec ${fondsLbl(prov)}` : 'Enregistré', { act: 'undo', id: ref.id, ep: sens === 'epargne' ? m : 0, prov, m });
    }
  } catch (e) { console.error(e); flash('Enregistrement impossible.'); }
  render();
}

/* ---------- import d'une capture bancaire : lue sur le téléphone, vérifiée avant d'ajouter ---------- */
let ocrW = null;
const chargeScript = src => new Promise((ok, ko) => { const el = document.createElement('script'); el.src = src; el.onload = ok; el.onerror = ko; document.head.appendChild(el); });
async function lecteur(prog) {
  if (ocrW) return ocrW;
  const base = new URL('vendor/ocr/', location.href).href;
  if (!window.Tesseract) await chargeScript(base + 'tesseract.min.js');
  ocrW = await window.Tesseract.createWorker('fra', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base.replace(/\/$/, ''), logger: prog });
  await ocrW.setParameters({ tessedit_pageseg_mode: '11' }); // texte épars : chaque libellé et chaque montant, même à côté d'une icône
  return ocrW;
}
const RX_INT = /virement depuis|virement vers|vers (?:mon |votre )?compte|compte joint|\(joint\)|entre (?:mes|vos) comptes|virement interne/i;
const RX_EP = /livret|epargne|épargne|\bpea\b|assurance.?vie|\bper\b|vir(?:ement)? (?:interne|permanent)|vers (?:mon |votre )?compte/i;
function trieLigne(o) {
  const t = `${o.libelle} ${o.brut}`, cat = B.devineCat(t, o.sens, F.importCats || {});
  const date = o.date > today() ? today() : o.date;
  const dup = OPS.find(x => x.sens === o.sens && x.montant === o.montant && Math.abs(B.diffDays(x.date, date)) <= 2);
  const rec = RECS.find(r => r.actif !== false && r.sens === o.sens && Math.abs(r.montant - o.montant) <= Math.max(100, Math.round(r.montant * 0.02)));
  const raison = dup ? (dup.recurrenceId ? 'Déjà cochée dans votre plan' : 'Déjà notée') : rec ? `Déjà dans votre plan : ${rec.libelle}` : RX_INT.test(t) ? 'Virement entre vos comptes : ni dépense ni revenu' : o.sens === 'sortie' && RX_EP.test(t) ? 'Mise de côté : elle se gère dans votre plan' : o.sens === 'entree' && o.montant >= 100000 ? 'Gros montant : vérifiez que ce n\'est pas un revenu déjà prévu' : !enRodage() && date < debutSuivi() ? 'Avant le début de votre suivi' : '';
  return { ...o, date, cat, cat0: cat, ok: !raison, raison };
}
async function importer(files) {
  files = [...(files || [])].filter(f => /^image\//.test(f.type));
  if (!files.length) return;
  const avant = sheet?.t === 'imp' && sheet.L ? sheet.L : [];
  sheet = { t: 'imp', etape: 'lecture', prog: 0, n: files.length, i: 0, L: avant }; render();
  let vu = 0;
  try {
    const w = await lecteur(m => { if (sheet?.t !== 'imp' || m.status !== 'recognizing text' || m.progress - vu < 0.1) return; vu = m.progress; sheet.prog = m.progress; render(); });
    const lu = [];
    for (const [i, f] of files.entries()) { vu = 0; Object.assign(sheet, { i, prog: 0 }); render(); const r = await w.recognize(f); lu.push(...B.lireReleve(r.data.words?.length ? B.lignesMots(r.data.words) : r.data.text, today())); }
    if (sheet?.t !== 'imp') return;
    const cle = o => [o.date, o.sens, o.montant, o.libelle].join('|'), deja = new Set(avant.map(cle));
    lu.forEach(o => { const x = trieLigne(o); if (!deja.has(cle(x))) { deja.add(cle(x)); avant.push(x); } });
    Object.assign(sheet, { etape: 'verif', L: avant.sort((a, b) => b.date.localeCompare(a.date)) });
    usage('captures');
  } catch (e) { console.error(e); sheet = { t: 'imp', etape: 'erreur', L: avant }; }
  render();
}
const impInput = (txt, cls) => `<label class="${cls}">${txt}<input type="file" accept="image/*" multiple data-imp hidden></label>`;
function impSheet() {
  const s = sheet;
  if (s.etape === 'lecture') return simpleSheet('Lecture de la capture', `<p class="center">${s.n > 1 ? `Capture ${s.i + 1} sur ${s.n}. ` : ''}Pépite lit vos opérations…</p><div class="gauge" style="--c:var(--blue)"><i style="width:${Math.max(4, Math.round((s.prog || 0) * 100))}%"></i></div><p class="soft small center">La lecture se fait sur votre téléphone : la capture n'est envoyée nulle part et n'est pas conservée. La première fois, l'appli télécharge son lecteur (environ 5 Mo).</p>`);
  if (s.etape === 'erreur') return simpleSheet('Lecture impossible', `<p>La capture n'a pas pu être lue. La première fois, il faut une connexion pour télécharger le lecteur.</p><div class="row">${impInput('Réessayer', 'btn sm')}</div>`);
  const L = s.L, ok = L.filter(o => o.ok), nd = ok.filter(o => o.sens === 'sortie').length, ne = ok.length - nd;
  const opts = o => (o.sens === 'entree' ? Object.entries(B.CATS_IN) : Object.entries(B.CATS).filter(([k]) => !B.EPARGNE_CATS.includes(k))).map(([k, c]) => `<option value="${k}" ${k === o.cat ? 'selected' : ''}>${c.ic} ${c.label}</option>`).join('');
  const lbl = [nd && `${nd} dépense${nd > 1 ? 's' : ''}`, ne && `${ne} rentrée${ne > 1 ? 's' : ''}`].filter(Boolean).join(' et ');
  return `<div class="sheet"><header><h3>Vérifiez avant d'ajouter</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>
${L.length ? `<p class="soft small">${L.length} opération${L.length > 1 ? 's' : ''} lue${L.length > 1 ? 's' : ''}. Cochez ce qu'il faut ajouter et corrigez la catégorie si besoin : Pépite retient vos corrections pour la prochaine fois.</p>` : '<p>Aucune opération reconnue. Essayez une capture où la liste des opérations est bien visible, avec les montants.</p>'}
${L.map((o, i) => `<div class="impl${o.ok ? ' on' : ''}"><button class="ppc" data-act="impok" data-i="${i}" aria-pressed="${o.ok}" aria-label="${o.ok ? 'Ne pas ajouter' : 'Ajouter'}">${o.ok ? '✓' : ''}</button><span class="opt"><b>${esc(o.libelle)}</b><small>${dShort(o.date)}${o.sansDate ? ' (date à vérifier)' : ''}${o.raison ? ` · ${esc(o.raison)}` : ''}</small><select data-f="imp.${i}.cat" aria-label="Catégorie">${opts(o)}</select></span><span class="opm${o.sens === 'entree' ? ' g' : ''}">${o.sens === 'entree' ? '+' : '−'}${money(o.montant)}</span></div>`).join('')}
<div class="row">${impInput('Une autre capture', 'btn ghost sm')}${ok.length ? `<button class="btn sm" data-act="impgo">Ajouter ${lbl}</button>` : ''}</div></div>`;
}
async function impEnregistre() {
  const L = (sheet?.L || []).filter(o => o.ok); if (!L.length) return;
  const b = writeBatch(db), now = Date.now(), appris = {};
  L.forEach((o, i) => b.set(doc(col('operations')), { sens: o.sens, montant: o.montant, categorie: o.cat, date: o.date, note: o.libelle.slice(0, 140), provision: null, defi: null, env: null, auteur: user.uid, creeLe: now + i, via: 'capture' }));
  sheet.L.forEach(o => { const k = B.cleLibelle(o.libelle); if (k && o.cat !== o.cat0) appris[`importCats.${k}`] = o.cat; });
  if (Object.keys(appris).length) b.update(fRef(), appris);
  try { await b.commit(); sheet = null; flash(`${L.length} opération${L.length > 1 ? 's' : ''} ajoutée${L.length > 1 ? 's' : ''}`, 'Depuis votre capture'); usage('saisies', { capture: increment(L.length) }); }
  catch (e) { console.error(e); flash('Enregistrement impossible.'); }
  render();
}
// Partage depuis l'appli bancaire (Android) : le service worker a mis les images de côté.
async function importPartage() {
  try {
    const c = await caches.open('pepite-partage'), ks = await c.keys();
    const files = await Promise.all(ks.map(async k => { const r = await c.match(k), bl = await r.blob(); return new File([bl], 'capture', { type: bl.type || 'image/png' }); }));
    await Promise.all(ks.map(k => c.delete(k)));
    if (files.length) importer(files); else flash('Aucune image reçue.');
  } catch (e) { console.error(e); }
}

/* ---------- à cocher : échéances et épargne du mois ---------- */
async function confirmOcc(rid, d, montant) {
  const r = RECS.find(x => x.id === rid); if (!r) return;
  const m = montant ?? r.montant;
  await addDoc(col('operations'), { sens: r.sens, montant: m, categorie: r.categorie, date: d <= today() ? d : today(), note: r.libelle, recurrenceId: rid, occ: d, auteur: user.uid, creeLe: Date.now(), via: 'echeance' });
  if (m > 0 && (B.FAMILLES[r.categorie] || {}).precaution) await updateDoc(fRef(), { epargne: increment(m) });
  if (m > 0 && r.categorie === 'provision') await updateDoc(fRef(), { [`provisions.${rid}`]: increment(m) });
  if (B.estEpargne(r)) flash(m ? `${eu(m, true)} mis de côté` : 'Noté : pas ce mois-ci', m ? 'Vous vous êtes payé en premier. Bravo.' : '');
  render();
}
// Passage à la v3 : l'ancien « virement d'épargne » devient une ligne d'épargne à cocher.
let migrating = false;
async function migrerEpargne() {
  if (migrating || !F || F.reglages.epV2) return;
  migrating = true;
  try {
    const b = writeBatch(db), vir = F.reglages.virement || 0;
    if (vir > 0) {
      const ref = doc(col('recurrences')), jour = F.reglages.jourPaie || 1, r = { id: ref.id, montant: vir, jour, frequence: 'mensuelle' };
      b.set(ref, { libelle: 'Épargne de précaution', sens: 'sortie', montant: vir, categorie: 'livret', jour, frequence: 'mensuelle', actif: true, manuel: true, creeLe: Date.now() });
      for (const o of OPS.filter(x => x.via === 'mois' && /^(Épargne|Placement) de /.test(x.note || ''))) {
        const occ = B.occurrences(r, B.addDays(o.date, -20), B.addDays(o.date, 40)).sort((a, c) => Math.abs(B.diffDays(a, o.date)) - Math.abs(B.diffDays(c, o.date)))[0];
        if (occ) b.update(doc(col('operations'), o.id), { sens: 'sortie', categorie: o.categorie === 'placement' ? 'placement' : 'livret', recurrenceId: ref.id, occ, via: 'echeance' });
      }
    }
    b.update(fRef(), { 'reglages.epV2': true, 'reglages.virement': 0 });
    await b.commit();
  } catch (e) { console.error(e); } finally { migrating = false; }
}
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
  for (const x of ob.pl) diagAdd(t, 'avenir', parseEuro(x.m) || 0);
  return t;
}
function diagIn() {
  const t = { rev: B.revenusMensuels(RECS), prelEss: 0, prelPlaisir: 0, engage: 0, quotEss: 0, quotPlaisir: 0 };
  for (const r of RECS) if (r.sens === 'sortie' && r.actif !== false) diagAdd(t, envDe(r.categorie), B.mensuel(r));
  for (const [k, m] of Object.entries(F.reglages.budgetsCat || {})) diagAdd(t, envDe(k), m || 0, true);
  return t;
}
/* ---------- mon diagnostic : repères courants, indicateur par indicateur ---------- */
const LOGEMENTS = [['locataire', 'Locataire'], ['credit', 'Propriétaire avec crédit'], ['proprio', 'Propriétaire sans crédit'], ['gratuit', 'Logé gratuitement']];
const nb = v => String(v).replace('.', ',');
const estLog = s => s.categorie === 'logement' && !/copro|charge|syndic/i.test(s.libelle || '');
// sorties : [{ categorie, libelle, m }] par mois ; budgets : quotidien par poste.
function avisCalc({ rev, sorties, budgets = {}, coussin = 0, besoin: bes = null, moisCoussin = 3, lg = null, dec = null }) {
  const isEp = x => B.EPARGNE_CATS.includes(x.categorie), env = k => envDe(k);
  const ch = sorties.filter(x => !isEp(x)), eps = sorties.filter(isEp);
  const S = (A, f = () => true) => A.filter(f).reduce((t, x) => t + (x.m || 0), 0);
  const lgQ = ch.some(estLog) && !lg;
  const estCredit = x => ['remboursement', 'immolocatif'].includes(x.categorie) || (x.categorie === 'assurances' && /cr[ée]dit|emprunt|pr[êe]t/i.test(x.libelle || '')) || (estLog(x) && lg === 'credit');
  const credits = lgQ ? null : S(ch, estCredit), logement = lg === 'gratuit' ? 0 : S(ch, estLog), creditsHL = S(ch, x => estCredit(x) && !estLog(x));
  const prelEss = S(ch, x => env(x.categorie) !== 'plaisir'), prelPl = S(ch, x => env(x.categorie) === 'plaisir');
  const bud = Object.entries(budgets).filter(([k]) => VIECATS.includes(k));
  const quotEss = bud.filter(([k]) => env(k) !== 'plaisir').reduce((t, [, v]) => t + (v || 0), 0), quotPl = bud.filter(([k]) => env(k) === 'plaisir').reduce((t, [, v]) => t + (v || 0), 0);
  const provT = S(eps, x => x.categorie === 'provision');
  const prel = S(ch), quot = quotEss + quotPl, epTot = S(eps) - provT, prec = S(eps, x => B.FAMILLES[x.categorie].precaution);
  const fam = {}; for (const x of eps) if (x.categorie !== 'provision') fam[x.categorie] = (fam[x.categorie] || 0) + x.m;
  const famP = Object.entries(fam).filter(([k]) => !B.FAMILLES[k].precaution).sort((a, b) => b[1] - a[1]);
  const libre = rev - prel - quot - epTot - provT, besoinM = bes ?? (prelEss + quotEss);
  const x = B.avis({ rev, libre, mis: epTot + provT, decouvert: dec, credits, coussin, besoin: besoinM, moisCoussin, prec, placRisque: S(eps, y => B.FAMILLES[y.categorie].perte), epTot, logement, essentiels: prelEss + quotEss, plaisir: prelPl + quotPl + provT, crypto: fam.crypto || 0, plac: epTot - prec, famMax: famP.length ? { k: famP[0][0], v: famP[0][1] } : null });
  return { x, lgQ, rev, logement, creditsHL, autres: prel - logement - creditsHL, prel, quot, provT, epTot, libre, fam, prec, coussin, besoin: besoinM, moisCoussin, ess: prelEss + quotEss, pl: prelPl + quotPl };
}
function avisData() {
  const pts = Object.entries(points()).filter(([, x]) => x.vert != null).sort().slice(-3);
  return avisCalc({ rev: B.revenusMensuels(RECS), sorties: RECS.filter(r => r.sens === 'sortie' && r.actif !== false).map(r => ({ categorie: r.categorie, libelle: r.libelle, m: B.mensuel(r) })), budgets: F.reglages.budgetsCat || {}, coussin: epargne(), moisCoussin: F.reglages.moisCoussin || 3, lg: F.reglages.logement, dec: pts.length ? pts.filter(([, x]) => x.vert === false).length : null });
}
function obAvisData() {
  const sorties = [];
  for (const c of CHARGES) { if (c.kid && !ob.kids) continue; const v = ob.ch[c.k]; if (v.on) sorties.push({ categorie: c.cat, libelle: c.l, m: c.k === 'poche' && KIDS?.length ? pocheMois() : parseEuro(v.m) || 0 }); }
  for (const x of ob.extra) sorties.push({ categorie: x.cat || 'divers', libelle: x.l, m: parseEuro(x.m) || 0 });
  for (const x of ob.pl) sorties.push({ categorie: x.cat || 'placement', libelle: x.l, m: parseEuro(x.m) || 0 });
  return avisCalc({ rev: obNums().rev, sorties, budgets: vcToCents(ob.vc), coussin: parseEuro(ob.ep) || 0, lg: ob.lg || null });
}
const lvl = n => n === 'vert' ? 'vert' : n === 'orange' ? 'orange' : n === 'rouge' ? 'rouge' : 'gris';
// Textes : ce que dit le repère, ce que ça veut dire pour vous, ce qu'on peut faire.
const AV = {
  plan: { t: 'Votre plan tient-il ?', v: (i) => i.libre >= 0 ? `${eu(i.libre, true)} encore libres chaque mois` : i.niv === 'orange' ? `il manque ${eu(i.manque, true)} pour votre objectif d'épargne` : `${eu(i.manque, true)} de trop chaque mois`, rep: 'ce qui sort ne dépasse pas ce qui rentre.',
    vert: 'Oui : tout ce que vous prévoyez tient dans vos revenus.', orange: 'Vos dépenses tiennent, mais votre objectif d\'épargne dépasse ce qui reste : la différence est à trouver dans votre quotidien.', rouge: 'Non : vous prévoyez plus que ce que vous gagnez. Le mois finira dans le rouge, ou sur votre épargne.',
    reco: i => i.niv === 'rouge' ? `Baissez de ${eu(i.manque, true)} par mois vos placements, votre épargne ou votre quotidien.` : i.niv === 'orange' ? `Trouvez ${eu(i.manque, true)} par mois dans votre quotidien : « Y arriver », dans Mon plan, vous montre où.` : '' },
  decouvert: { t: 'Découvert', v: i => i.v ? `Compte dans le rouge ${i.v > 1 ? `${i.v} fois` : 'une fois'} sur les derniers points du mois` : 'Compte dans le vert à chaque point du mois', rep: 'zéro découvert, car agios et commissions coûtent cher.',
    vert: 'Rien à signaler.', orange: 'Une fois dans le rouge : à surveiller.', rouge: 'Le rouge revient : c\'est le premier point à régler.',
    reco: i => i.niv !== 'vert' ? 'Avant d\'épargner plus, visez un mois complet dans le vert : réduisez un temps sorties et achats, et revoyez au point du mois le poste qui a débordé.' : '' },
  endettement: { t: 'Taux d\'endettement', v: i => i.v == null ? 'Indiquez votre situation de logement plus bas.' : `${nb(i.v)} % de vos revenus partent en crédits`, rep: 'plafond de 35 %, assurance comprise, imposé aux banques par le Haut Conseil de stabilité financière.',
    vert: 'Vos crédits laissent de la marge : un nouveau projet reste finançable.', orange: 'Vous approchez du plafond : un nouveau crédit serait difficile à obtenir.', rouge: 'Au-dessus de 35 %, une banque refusera en général un nouveau crédit.',
    reco: i => i.niv === 'rouge' ? `Il faudrait ${eu(i.exces, true)} de mensualités en moins pour repasser sous 35 %. Pistes : changer d'assurance emprunteur (possible à tout moment), rembourser d'abord les crédits à la consommation.` : i.niv === 'orange' ? 'Pas de nouveau crédit pour l\'instant. Une assurance emprunteur moins chère peut faire baisser vos mensualités.' : '' },
  coussin: { t: 'Épargne de précaution', v: (i, d) => i.v == null ? 'Renseignez vos dépenses pour la calculer.' : `${nb(i.v)} mois de dépenses essentielles de côté (${eu(d.coussin, true)})`, rep: d => `3 à 6 mois de dépenses courantes, selon la plupart des banques et des conseillers. Votre objectif : ${d.moisCoussin} mois, soit ${eu(d.besoin * d.moisCoussin, true)}.`,
    vert: 'Votre filet de sécurité est en place.', orange: 'C\'est un début : un imprévu un peu lourd vous mettrait en difficulté.', rouge: 'Une panne ou une perte de revenu passerait par le découvert ou par un crédit.',
    reco: (i, d) => i.manque > 0 ? `Il manque ${eu(i.manque, true)}. ${i.delai ? `Au rythme actuel (${eu(d.prec, true)} par mois), comptez ${i.delai} mois.` : 'Prévoyez une ligne d\'épargne de précaution dans votre plan.'}` : '' },
  ordre: { t: 'L\'ordre des étapes', v: i => i.coussinOk ? 'Précaution faite : vous pouvez investir' : i.placRisque ? `${eu(i.placRisque, true)} par mois placés avec un risque de perte, précaution incomplète` : 'Pas de placement à risque tant que la précaution n\'est pas faite', rep: 'd\'abord l\'épargne de précaution, ensuite les placements qui peuvent baisser.',
    vert: 'Vous construisez dans le bon ordre.', orange: 'Si un imprévu tombe, vous pourriez devoir revendre un placement au mauvais moment, voire à perte.',
    reco: i => i.niv === 'orange' ? `Orientez ${eu(i.redir, true)} par mois de vos placements vers votre épargne de précaution, le temps de la compléter.` : '' },
  epargne: { t: 'Taux d\'épargne', v: (i, d) => `${nb(i.v ?? 0)} % de vos revenus mis de côté (${eu(d.epTot, true)} par mois)`, rep: '20 % des revenus (règle 50/30/20). Les ménages français épargnent autour de 18 % de leur revenu disponible.',
    vert: 'Vous mettez de côté autant ou plus que le repère.', orange: 'Un bon rythme pour démarrer.', rouge: 'C\'est trop peu pour faire face aux imprévus et préparer l\'avenir.',
    reco: (i, d) => i.manque > 0 ? `Pour atteindre 20 % : ${eu(i.manque, true)} de plus par mois. ${d.libre > 0 ? `Vous avez ${eu(d.libre, true)} encore libres : commencez par là.` : 'Cherchez-les d\'abord dans le plaisir et les abonnements.'} Et à chaque hausse de salaire, augmentez votre épargne d'un point.` : '' },
  logement: { t: 'Logement', v: i => `${nb(i.v)} % de vos revenus pour vous loger`, rep: 'un tiers des revenus au plus.',
    vert: 'Votre logement pèse raisonnablement.', orange: 'Votre logement pèse lourd : il réduit votre marge pour le reste.', rouge: 'Votre logement absorbe une très grosse part de vos revenus.',
    reco: i => i.niv !== 'vert' ? 'Difficile à changer vite : gardez-le en tête pour un prochain déménagement ou une renégociation de crédit.' : '' },
  essentiels: { t: 'Dépenses essentielles', v: i => `${nb(i.v ?? 0)} % de vos revenus`, rep: '50 % au plus (règle 50/30/20) : logement, crédits, énergie, assurances, courses, transport, santé.',
    vert: 'Vos besoins de base laissent de la place.', orange: 'Les essentiels prennent beaucoup de place.', rouge: 'Les essentiels absorbent la plus grande partie de vos revenus.',
    reco: i => i.exces > 0 ? `Pour revenir à 50 % : ${eu(i.exces, true)} de moins par mois. Assurances, énergie, box et forfait mobile se renégocient souvent sans rien changer à votre vie.` : '' },
  plaisir: { t: 'Plaisir', v: i => `${nb(i.v ?? 0)} % de vos revenus`, rep: '30 % au plus (règle 50/30/20) : sorties, loisirs, achats, abonnements, provisions pour les vacances.',
    vert: 'Vous vous faites plaisir sans déborder.', orange: 'Le plaisir déborde un peu.',
    reco: i => i.exces > 0 ? `${eu(i.exces, true)} de moins par mois pour revenir à 30 %. Commencez par le tour de vos abonnements.` : '' },
  crypto: { t: 'Crypto-actifs', v: i => `${nb(i.v)} % de ce que vous mettez de côté chaque mois`, rep: 'beaucoup de conseillers recommandent au plus 5 à 10 % de son patrimoine financier, et seulement de l\'argent qu\'on peut se permettre de perdre.',
    vert: 'Une part mesurée.', orange: 'Une part élevée pour un actif aussi volatil.', rouge: 'Une part très élevée : une chute du marché pèserait lourd sur votre épargne.',
    reco: i => i.exces > 0 ? `Pour revenir à 10 % : ${eu(i.exces, true)} de moins par mois en crypto, à orienter vers une autre famille.` : '' },
  diversif: { t: 'Diversification', v: i => `${B.CATS[i.fam].label} : ${i.v} % de vos placements`, rep: 'ne pas mettre tous ses œufs dans le même panier : répartir entre plusieurs familles limite le risque.',
    vert: 'Vos placements sont répartis.', orange: 'Une seule famille concentre presque tout.',
    reco: i => i.niv === 'orange' ? 'Pour vos prochains versements, regardez une autre famille. Voir « Les familles de placement ».' : '' }
};
const prioTxt = i => i.id === 'plan' && i.niv === 'orange' ? 'trouver de quoi tenir votre objectif' : PRIOTXT[i.id];
const PRIOTXT = { plan: 'rééquilibrer votre plan', decouvert: 'sortir du découvert', endettement: 'votre taux d\'endettement', coussin: 'votre épargne de précaution', ordre: 'la précaution avant les placements', epargne: 'votre taux d\'épargne', logement: 'le poids du logement', essentiels: 'vos dépenses essentielles', plaisir: 'vos dépenses plaisir', crypto: 'la part de crypto', diversif: 'la répartition de vos placements' };
const avTxt = (k, i, d) => typeof AV[i.id][k] === 'function' ? AV[i.id][k](i, d) : AV[i.id][k];
function avisRow(i, d) {
  const T = AV[i.id], r = avTxt('reco', i, d);
  return `<div class="sante ${lvl(i.niv)}"><span class="feu"></span><div><b>${T.t}</b><small>${avTxt('v', i, d)}</small>${i.niv ? `<p>${T[i.niv] || ''}</p>` : ''}${r ? `<p class="reco">${r}</p>` : ''}<small class="soft">Repère : ${typeof T.rep === 'function' ? T.rep(d) : T.rep}</small></div></div>`;
}
// Camembert en anneau, avec sa légende.
function pie(parts, centre, sub = '', base = 0) {
  const P = parts.filter(x => x.v > 0), tot = P.reduce((t, x) => t + x.v, 0) || 1, ref = base || tot; let a = 0;
  const stops = P.map(x => { const s0 = a; a += x.v / tot * 100; return `${x.c} ${s0.toFixed(2)}% ${a.toFixed(2)}%`; }).join(',');
  return `<div class="piew"><div class="pie" style="background:conic-gradient(${stops || 'var(--line) 0 100%'})"><span><b>${centre}</b>${sub ? `<small>${sub}</small>` : ''}</span></div>
<ul class="leg">${P.map(x => `<li><i style="background:${x.c}"></i><span>${x.l}</span><b>${Math.round(x.v / ref * 100)} %</b><small>${eu(x.v, true)}</small></li>`).join('')}</ul></div>`;
}
const pieRevenus = d => pie([{ l: 'Logement', v: d.logement, c: '#e07a3f' }, { l: 'Autres crédits', v: d.creditsHL, c: '#d4537e' }, { l: 'Autres charges', v: d.autres, c: '#9a94b0' }, { l: 'Quotidien', v: d.quot, c: '#2f6feb' }, { l: 'Provisions', v: d.provT, c: '#f08c5a' }, { l: 'Épargne et placements', v: d.epTot, c: '#13a05a' }, { l: 'Encore libre', v: Math.max(0, d.libre), c: '#d9cfb8' }],
  eu(d.rev, true), d.libre < 0 ? `<em class="neg">−${eu(-d.libre, true)} par mois</em>` : 'par mois', d.rev);
const pieEpargne = d => pie(Object.entries(d.fam).map(([k, v]) => ({ l: B.CATS[k].label, v, c: FAMCOL[k] })), eu(d.epTot, true), 'par mois');
function cmp5030(d) {
  const r = d.rev || 1, row = (l, v, rep, bad) => { const pc = Math.round(v / r * 100); return `<div class="cmp"><span>${l}</span><div class="bar"><i class="${bad(pc) ? 'over' : ''}" style="width:${Math.min(100, pc)}%"></i><em style="left:${rep}%"></em></div><b>${pc} %</b><small>repère ${rep} %</small></div>`; };
  return `<h4>Face à la règle 50/30/20</h4>${row('Essentiels', d.ess, 50, p => p > 50)}${row('Plaisir', d.pl + d.provT, 30, p => p > 30)}${row('Épargne', d.epTot, 20, p => p < 20)}`;
}
// Carte compacte dans Mon plan.
function diagCard(d) {
  const x = d.x.filter(i => i.niv), v = x.filter(i => i.niv === 'vert').length, top = B.priorites(d.x, 1, prioBoost())[0];
  return `<button class="card stepc santec" data-act="diag"><span class="feux">${x.map(i => `<i class="${i.niv}"></i>`).join('')}</span><span><small>${v} indicateur${v > 1 ? 's' : ''} au vert sur ${x.length}</small><b>${top ? `À corriger d'abord : ${prioTxt(top)}` : 'Tout est au vert'}</b></span>${I.chev}</button>`;
}
function diagView() {
  const d = avisData(), x = d.x.filter(i => i.niv), v = x.filter(i => i.niv === 'vert').length, pr = B.priorites(d.x, 3, prioBoost()), rouges = x.filter(i => i.niv === 'rouge').length;
  const lg = F.reglages.logement;
  return `${topbar()}<main class="view"><button class="backlink" data-act="go" data-v="plan">‹ Mon plan</button><h2>Mon diagnostic</h2>
<section class="hero"><div class="say">${MASCOT(rouges ? 'inquiete' : v === x.length ? 'fiere' : 'clin-doeil', 'hm', rouges ? 'bite' : 'point')}<p><b>${v} indicateur${v > 1 ? 's' : ''} au vert sur ${x.length}.</b> ${pr.length ? `Voici ${pr.length > 1 ? `les ${pr.length} points` : 'le point'} à travailler en priorité.` : 'Rien à corriger : continuez comme ça.'}</p></div></section>
${pr.length ? `<section class="card"><h3>Vos priorités</h3>${pr.map((i, n) => `<div class="prio ${i.niv}"><span class="num">${n + 1}</span><div><b>${AV[i.id].t}</b><small>${avTxt('v', i, d)}</small><p>${avTxt('reco', i, d) || AV[i.id][i.niv]}</p></div></div>`).join('')}</section>` : ''}
<section class="card"><h3>Où vont vos revenus</h3>${pieRevenus(d)}${cmp5030(d)}</section>
${d.epTot ? `<section class="card"><h3>Où va votre épargne</h3>${pieEpargne(d)}<p class="soft small">${Math.round(d.prec / d.epTot * 100)} % disponible à tout moment sans risque de perte.</p></section>` : ''}
<section class="card"><h3>Mon avis, ligne par ligne</h3>${d.x.map(i => avisRow(i, d)).join('')}</section>
<section class="card"><h3>Votre logement</h3><p class="soft small">Pour savoir si votre loyer ou votre mensualité compte comme un crédit.</p><div class="pills">${LOGEMENTS.map(([k, l]) => `<button class="pill" data-act="logset" data-v="${k}" aria-pressed="${lg === k}">${l}</button>`).join('')}</div></section>
<p class="soft small">Ces repères sont ceux qu'utilisent couramment banques et conseillers. Ils parlent de votre budget et de grandes familles d'épargne, jamais d'un produit. Pour choisir un placement adapté à votre situation, adressez-vous à un conseiller en investissements financiers (CIF) enregistré à l'Orias.</p>
</main>${tabbar()}`;
}
// À l'inscription : la répartition et les priorités, sans rien à choisir.
function obDiagHTML(d) {
  const pr = B.priorites(d.x, 3, prioBoost());
  return `<div class="card"><h3>Où vont vos revenus</h3>${pieRevenus(d)}${cmp5030(d)}</div>
${pr.length ? `<div class="card"><h3>Vos priorités</h3>${pr.map((i, n) => `<div class="prio ${i.niv}"><span class="num">${n + 1}</span><div><b>${AV[i.id].t}</b><small>${avTxt('v', i, d)}</small><p>${avTxt('reco', i, d) || AV[i.id][i.niv]}</p></div></div>`).join('')}</div>` : '<div class="card"><p>Rien à corriger : votre budget respecte les repères courants.</p></div>'}
<p class="soft small">Le diagnostic complet, indicateur par indicateur, vous attend dans Mon plan.</p>`;
}

/* ---------- défis : faire baisser un poste du quotidien ---------- */
// Des gestes concrets, sans marque ni enseigne. gain : ordre de grandeur, quand on peut le donner.
const ASTUCES = {
  courses: [['liste', 'Faire une liste avant chaque course, et s\'y tenir'], ['menus', 'Prévoir les menus de la semaine avant d\'écrire la liste'], ['kilo', 'Comparer le prix au kilo, pas le prix du paquet'], ['mdd', 'Essayer les marques de distributeur sur 5 produits du quotidien'], ['hebdo', 'Une grosse course par semaine plutôt que plusieurs petites'], ['frigo', 'Vérifier le frigo et cuisiner les restes avant de racheter'], ['drive', 'Passer par le drive pour éviter les achats d\'impulsion'], ['faim', 'Ne jamais faire les courses le ventre vide']],
  midi: [['gamelle', 'Préparer une gamelle la veille en cuisinant un peu plus au dîner'], ['sandwich', 'Un sandwich maison plutôt qu\'un repas acheté'], ['fruit', 'Un fruit ou un en-cas apporté de la maison quand la faim est légère'], ['batch', 'Cuisiner le dimanche pour trois midis de la semaine'], ['quota', 'Se fixer un nombre de repas dehors par semaine, par exemple deux'], ['boisson', 'Emporter boisson, fruit et dessert de la maison'], ['collegues', 'Proposer un midi gamelle aux collègues']],
  sorties: [['choisir', 'Choisir à l\'avance les sorties du mois'], ['maison', 'Remplacer un resto sur deux par un dîner à la maison avec des amis'], ['midi', 'Préférer les formules du midi, souvent moins chères que le soir'], ['plafond', 'Se fixer un budget avant chaque sortie']],
  shopping: [['48h', 'Attendre 48 heures avant tout achat non prévu'], ['newsletters', 'Se désabonner des lettres promotionnelles'], ['vendre', 'Vendre ce qui ne sert plus avant d\'acheter'], ['occasion', 'Acheter d\'occasion, surtout pour les enfants']],
  loisirs: [['tri', 'Garder seulement les activités vraiment utilisées'], ['gratuit', 'Chercher les activités gratuites de votre ville'], ['emprunter', 'Emprunter à la médiathèque plutôt qu\'acheter']],
  transport: [['regrouper', 'Regrouper les trajets en voiture'], ['comparer', 'Comparer les prix à la pompe avant de faire le plein'], ['pneus', 'Vérifier la pression des pneus chaque mois'], ['souple', 'Une conduite plus souple, sans à-coups'], ['velo', 'Marche ou vélo pour les trajets de moins de 3 km']],
  cadeaux: [['budget', 'Fixer un budget par cadeau à l\'avance'], ['tirage', 'Proposer un tirage au sort en famille pour Noël'], ['provision', 'Remplir une provision cadeaux chaque mois']],
  divers: [['nommer', 'Noter la vraie catégorie de chaque dépense : ce qu\'on nomme, on le maîtrise'], ['48h', 'Attendre 48 heures avant tout achat non prévu']]
};
const moisDefi = () => enRodage() ? debutSuivi() : B.debutMois(today());
// Les défis d'un mois : { id: défi }. Ancien format (un seul défi par mois) lu comme { d1: défi }.
function defisDe(k) {
  const v = (F.defis || {})[k]; if (!v) return [];
  if (typeof v.cat === 'string' && v.cible != null) return [{ id: 'd1', type: 'cat', ...v }];
  return Object.entries(v).filter(([, D]) => D && D.cible != null).map(([id, D]) => ({ type: 'cat', ...D, id }));
}
const tousDefis = () => Object.keys(F.defis || {}).flatMap(k => defisDe(k).map(D => ({ ...D, k })));
const defiNom = D => D.nom || VIELBL[D.cat] || (B.CATS[D.cat] || B.CATS.divers).label;
const defiLbl = cat => VIELBL[cat] || (B.CATS[cat] || B.CATS.divers).label;
const gainsDefis = () => tousDefis().reduce((t, D) => t + (D.statut ? D.gain || 0 : 0), 0);
const moisRef = m => ({ start: m, next: B.moisSuivant(m) });
const dPath = (k, id) => `defis.${k}.${id}`;
let migDefis = false;
async function migrerDefis() {
  if (migDefis || !F?.defis) return;
  const up = {};
  for (const [k, v] of Object.entries(F.defis)) if (v && typeof v.cat === 'string' && v.cible != null) up[`defis.${k}`] = { d1: { ...v, id: 'd1', type: 'cat' } };
  if (!Object.keys(up).length) return;
  migDefis = true; try { await updateDoc(fRef(), up); } catch (e) { console.error(e); } finally { migDefis = false; }
}
// Le repas du midi : ce qu'un repas dehors coûte vraiment, et combien on peut s'en permettre.
const GAMELLE = 400;
const astOuvert = new Set();
const opsMidi = () => OPS.filter(o => o.sens === 'sortie' && o.categorie === 'midi' && B.estNotee(o));
const prixRepas = () => { const ops = opsMidi(); return ops.length >= 3 ? Math.round(ops.slice(0, 20).reduce((t, o) => t + o.montant, 0) / Math.min(20, ops.length)) : 1500; };
function aideMidi(D, m) {
  const ops = opsMidi(), prix = prixRepas();
  const n = ops.filter(o => o.date >= m.start && o.date < m.next).length, max = Math.floor(D.cible / prix);
  return `<p class="aide">Un repas acheté vous coûte en moyenne <b>${eu(prix)}</b>${ops.length >= 3 ? '' : ' (estimation)'}, une gamelle maison environ ${eu(GAMELLE, true)} : chaque gamelle vous fait gagner <b>${eu(prix - GAMELLE)}</b>. Pour tenir le défi : <b>${max} repas achetés</b> au plus ce mois-ci (${n} pour l'instant).</p>`;
}
function defiBloc(D, k) {
  const rod = enRodage(), m = moisRef(k), dep = rod ? 0 : B.depDefi(OPS, D, m), tps = rod ? 0 : rythme(calc()).temps, ov = dep > D.cible;
  const A = astucesPour(D.cat), ch = A.filter(([id]) => (D.astuces || {})[id]);
  return `<div class="dbloc"><div class="envh"><b>${(B.CATS[D.cat] || B.CATS.divers).ic} ${esc(defiNom(D))}</b><span class="soft small">${rod ? `dès le 1er ${nomMois(k)}` : ov ? `dépassé de ${eu(dep - D.cible, true)}` : `reste ${eu(D.cible - dep, true)}`}</span></div>
<div class="envh"><span>${money(dep, '', true)} <small class="soft">sur ${eu(D.cible, true)}</small></span><span class="soft small">avant : ${eu(D.base, true)}</span></div>
<div class="gauge trait${ov ? ' over' : dep > D.cible * tps / 100 + D.cible * 0.1 ? ' vite' : ''}" style="--c:var(--grow)"><i style="width:${Math.min(100, Math.round(dep / (D.cible || 1) * 100))}%"></i><em style="left:${tps}%"></em></div>
${dOuv.has(D.id) ? `<p class="soft small">Gain visé : <b>${eu(D.base - D.cible, true)}</b> par mois.${D.type === 'tag' ? ' Marquez ces dépenses avec 🎯 au moment de les noter.' : ''}</p>
${D.cat === 'midi' && D.type !== 'tag' ? aideMidi(D, m) : ''}
${(() => { const ok = ch.filter(([id]) => D.astuces[id] === 'ok').length, ouv = astOuvert.has(D.id);
  if (!ch.length) return `<button class="astsum" data-act="astuces" data-d="${D.id}"><span>💡 Des gestes pour y arriver</span><b>Choisir</b></button>`;
  return `<button class="astsum" data-act="astplie" data-d="${D.id}" aria-expanded="${ouv}"><span>💡 ${ch.length} astuce${ch.length > 1 ? 's' : ''}${ok ? ` dont ${ok} appliquée${ok > 1 ? 's' : ''}` : ' à tester'}</span><b>${ouv ? 'Replier' : 'Voir'}</b></button>${ouv ? ch.map(([id, tx]) => `<button class="ast${D.astuces[id] === 'ok' ? ' ok' : ''}" data-act="astok" data-d="${D.id}" data-id="${id}"><span class="ppc">${D.astuces[id] === 'ok' ? '✓' : ''}</span><span>${tx}<small>${D.astuces[id] === 'ok' ? 'Vous l\'appliquez' : 'À tester : cochez quand c\'est fait'}</small></span></button>`).join('') + `<button class="link" data-act="astuces" data-d="${D.id}">Changer d'astuces</button>` : ''}`; })()}
<button class="link stop" data-act="defistop" data-d="${D.id}">${arm === 'defistop' + D.id ? `Confirmer : arrêter le défi ${esc(defiNom(D)).toLowerCase()}` : 'Arrêter ce défi'}</button><button class="link" data-act="dplie" data-d="${D.id}">Replier</button>` : `<button class="link dmore" data-act="dplie" data-d="${D.id}">Astuces et détails</button>`}</div>`;
}
/* ---------- gestes : ce qu'on n'a pas dépensé mérite d'être fêté ---------- */
const gestesDe = k => Object.values((F.gestes || {})[k] || {});
const tousGestes = () => Object.values(F.gestes || {}).flatMap(o => Object.values(o));
const sommeG = L => L.reduce((t, g) => t + (g.m || 0), 0);
const BRAVO = ['C\'est comme ça que les habitudes changent.', 'Votre défi vous dit merci.', 'Pièce après pièce, votre pépite grandit.', 'Un petit geste, un vrai résultat.', 'Votre futur vous remercie.'];
function gesteBloc(k) {
  const G = gestesDe(k), n = G.length;
  return `<div class="geste"><button class="btn gr sm" data-act="geste">💪 J'ai tenu bon</button><span class="small">${n ? `<b>${n} geste${n > 1 ? 's' : ''}</b> · ${eu(sommeG(G), true)} gardés ce mois-ci` : 'Un repas fait maison, un achat reporté : notez-le, ça compte.'}</span></div>`;
}
const prefill = (D, txt) => D?.cat === 'midi' ? inEuro(Math.max(0, prixRepas() - (/gamelle/i.test(txt || '') ? GAMELLE : 100))) : '';
function gesteSheet() {
  const k = moisDefi(), L = defisDe(k), g = sheet;
  const opts = L.flatMap(D => astucesPour(D.cat).filter(([id]) => (D.astuces || {})[id]).map(([id, tx]) => [D.id, id, tx]));
  return simpleSheet('J\'ai tenu bon', `<p class="soft">Qu'avez-vous fait à la place de dépenser ?</p><div class="pills col">${opts.map(([di, id, tx]) => `<button class="pill" data-act="gestea" data-d="${di}" data-a="${id}" aria-pressed="${g.di === di && g.a === id}">${tx}</button>`).join('')}<button class="pill" data-act="gestea" data-d="${L[0]?.id || ''}" data-a="" aria-pressed="${g.a === '' && g.choisi}">Autre chose</button></div>
${g.a === '' && g.choisi ? '<label>Ce que vous avez fait<input data-f="sheet.txt" maxlength="80" placeholder="Un fruit au lieu d\'un sandwich acheté"></label>' : ''}
<label>Ce que vous auriez dépensé<span class="amt"><input inputmode="decimal" data-f="sheet.m" value="${esc(g.m || '')}" placeholder="12"><b>€</b></span></label>
<p class="soft small">Ces euros sont restés sur votre compte : ils sont déjà dans « Il vous reste ». Le geste, lui, mérite d'être compté.</p>`,
    '<div class="row"><button class="btn gr sm" data-act="gestesave">C\'est noté</button></div>');
}
function bravoSheet() {
  const { m, n, tot } = sheet, nx = n < 5 ? [5, 'Cinq gestes'] : n < 10 ? [10, 'Dix gestes'] : null;
  return `<div class="sheet cele">${MASCOT('eblouie', 'xl', 'wave', 'wide')}<h3>Bravo !</h3><p>${m ? `<b>${eu(m)}</b> gardés. ` : 'Geste noté. '}${BRAVO[n % BRAVO.length]}</p><p>Ce mois-ci : <b>${n} geste${n > 1 ? 's' : ''}</b>, ${eu(tot, true)} gardés.</p>${nx ? `<p class="soft small">Encore ${nx[0] - n} geste${nx[0] - n > 1 ? 's' : ''} pour la pépite « ${nx[1]} ».</p>` : ''}<div class="row"><button class="btn" data-act="close">Merci !</button></div></div>`;
}
function defiCard() {
  if (!DEFIS) return '';
  const k = moisDefi(), L = defisDe(k);
  if (!L.length) {
    if (ls.get('pb-defioff-' + k, '')) return '';
    const pr = propDefis()[0];
    return `<section class="card defic"><h3>🎯 Votre défi pour ${nomMois(k)}</h3>${pr ? `<p>${(B.CATS[pr.cat] || B.CATS.divers).ic} <b>${defiLbl(pr.cat)}</b> : ${pr.mesure ? 'vous dépensez en moyenne' : 'votre budget est de'} ${eu(pr.base, true)} par mois. Défi : <b>${eu(pr.cible, true)}</b>, soit ${eu(pr.gain, true)} de gagnés.</p>` : '<p>Choisissez un poste que vous savez trop haut, et fixez-vous un objectif.</p>'}
<p class="soft small">${pr && B.catsProfil(pfActif()).includes(pr.cat) ? 'Choisi d\'après ce que vous m\'avez dit. ' : ''}Une petite marche à chaque fois : c'est comme ça que les habitudes changent.</p>
<div class="row">${pr ? `<button class="btn gr sm" data-act="defigo" data-c="${pr.cat}">Relever le défi</button>` : ''}<button class="btn ghost sm" data-act="defis">${pr ? 'Un autre défi' : 'Choisir un défi'}</button></div><button class="link" data-act="defioff" data-k="${k}">Pas ce mois-ci</button></section>`;
  }
  return `<section class="card defic"><h3>🎯 ${L.length > 1 ? 'Mes défis' : 'Mon défi'} ${deMois(k)}</h3>${L.map(D => defiBloc(D, k)).join('')}
${gesteBloc(k)}
${L.length < B.MAX_DEFIS ? '<button class="link more" data-act="defis">+ Ajouter un défi</button>' : ''}
${gainsDefis() ? `<p class="soft small">Depuis le début : <b>${eu(gainsDefis(), true)}</b> économisés grâce aux défis.</p>` : ''}</section>`;
}
function defisSheet() {
  const k = moisDefi(), pris = defisDe(k).map(D => D.type === 'cat' ? D.cat : null);
  const pr = propDefis().filter(x => !pris.includes(x.cat));
  const plein = defisDe(k).length >= B.MAX_DEFIS;
  return simpleSheet('Choisir un défi', plein ? '<p>Trois défis à la fois au plus : au-delà, on s\'éparpille. Arrêtez-en un pour en lancer un autre.</p>' : `<button class="pl" data-act="mondefi"><span><b>✏️ Créer mon défi</b><small>Un poste que vous savez trop haut : les habits des enfants, le tabac, les jeux…</small></span>${I.chev}</button>
${(F.profil?.traits || []).map(k => B.PROFIL_TRAITS[k]).filter(T => T?.defi && !defisDe(k).some(D => (D.nom || '').toLowerCase() === T.defi.toLowerCase())).map(T => `<button class="pl" data-act="mondefi" data-nom="${esc(T.defi)}" data-tc="${T.tc}"><span><b>🎯 ${T.defi}</b><small>D'après ce que vous m'avez dit</small></span>${I.chev}</button>`).join('')}<h4>Proposés par l'appli</h4><p class="soft small">En haut, le poste où l'effort rapporte le plus.</p>${pr.map(x => `<button class="pl" data-act="defigo" data-c="${x.cat}"><span><b>${(B.CATS[x.cat] || B.CATS.divers).ic} ${defiLbl(x.cat)}</b><small>${eu(x.base, true)} → ${eu(x.cible, true)} par mois${x.mesure ? '' : ' (d\'après votre budget)'}</small></span><span class="iv g">−${eu(x.gain, true)}</span>${I.chev}</button>`).join('') || '<p class="soft small">Indiquez vos budgets du quotidien dans Mon plan pour avoir des propositions.</p>'}`);
}
// Créer son défi : une catégorie entière, ou des dépenses qu'on marque soi-même.
const CATS_DEFI = () => [...new Set([...B.DEFI_CATS, ...VIECATS.filter(k => k !== 'sante')])];
function monDefiSheet() {
  const S = sheet, tag = S.c === 'autre';
  return simpleSheet('Créer mon défi', `<p class="small"><b>Sur quoi ?</b></p><div class="pills">${CATS_DEFI().map(k => `<button class="pill" data-act="mdcat" data-v="${k}" aria-pressed="${S.c === k}">${B.CATS[k].ic} ${defiLbl(k)}</button>`).join('')}<button class="pill" data-act="mdcat" data-v="autre" aria-pressed="${tag}">✏️ Autre chose</button></div>
${tag ? `<label>Nom du défi<input data-f="sheet.nom" value="${esc(S.nom || '')}" placeholder="Habits des filles" maxlength="40"></label><label>Ça ressemble à<select data-f="sheet.tc">${CATS_DEFI().map(k => `<option value="${k}" ${S.tc === k ? 'selected' : ''}>${B.CATS[k].ic} ${defiLbl(k)}</option>`).join('')}</select></label><p class="soft small">Au moment de noter une dépense, touchez 🎯 et le nom de votre défi : seules ces dépenses comptent.</p>` : ''}
${S.c ? `<label>Aujourd'hui, environ, par mois<span class="amt"><input inputmode="decimal" data-f="sheet.base" value="${esc(S.base || '')}"><b>€</b></span></label>
<label>Mon objectif, par mois<span class="amt"><input inputmode="decimal" data-f="sheet.cible" value="${esc(S.cible || '')}"><b>€</b></span></label>
<p class="soft small">Une marche de 5 à 15 % se tient mieux qu'un grand saut. Vous pourrez baisser encore le mois suivant.</p>${S.err ? `<p class="err">${S.err}</p>` : ''}` : ''}`,
    S.c ? '<div class="row"><button class="btn gr" data-act="mondefigo">Lancer mon défi</button></div>' : '');
}
function astucesSheet() {
  const D = defisDe(moisDefi()).find(x => x.id === sheet.d); if (!D) return simpleSheet('Mes astuces', '');
  return simpleSheet(`Astuces : ${esc(defiNom(D)).toLowerCase()}`, `<p class="soft">Choisissez deux ou trois gestes à tester ce mois-ci. Au point du mois, vous garderez ceux qui marchent.</p>${astucesPour(D.cat).map(([id, tx]) => `<button class="ast${(D.astuces || {})[id] ? ' ok' : ''}" data-act="astset" data-d="${D.id}" data-id="${id}"><span class="ppc">${(D.astuces || {})[id] ? '✓' : ''}</span><span>${tx}</span></button>`).join('')}`);
}
// Au point du mois : chaque défi du mois écoulé, et son palier suivant.
function defiPoint(m) {
  const L = defisDe(m.start); if (!L.length) return '';
  const nk = B.moisSuivant(m.start), suiv = defisDe(nk).map(D => D.id);
  return L.map(D => {
    const dep = B.depDefi(OPS, D, m), ok = dep <= D.cible, gain = Math.max(0, D.base - dep);
    const base2 = ok ? Math.min(dep, D.cible) : D.base, cible2 = ok ? B.cibleDefi(D.cat, base2) : D.cible;
    return `<h4>🎯 Défi : ${esc(defiNom(D)).toLowerCase()}</h4><p>${ok ? `<b>Réussi !</b> ${eu(dep, true)} pour ${eu(D.cible, true)} visés.` : `<b>Pas cette fois</b> : ${eu(dep, true)} pour ${eu(D.cible, true)} visés.`}${gain ? ` ${eu(gain, true)} de moins qu'avant.` : ''}</p>
${gain && !D.verse ? `<div class="row"><button class="btn gr sm" data-act="defiverse" data-m="${m.start}" data-d="${D.id}" data-v="${gain}">Mettre ${eu(gain, true)} de côté</button></div>` : D.verse ? `<p class="soft small">${eu(D.verse, true)} ajoutés à votre épargne.</p>` : ''}
${suiv.includes(D.id) ? '' : `<p class="soft small">${ok ? 'Palier suivant' : 'On retente'} en ${nomMois(nk)} : ${eu(cible2, true)}.</p><div class="row"><button class="btn sm" data-act="defisuite" data-m="${m.start}" data-d="${D.id}" data-b="${base2}" data-cb="${cible2}">${ok ? 'Relever le palier suivant' : 'Retenter'}</button></div>`}`;
  }).join('');
}

/* ---------- le point du mois ---------- */
// Une fois par mois terminé : ce qui a été dépensé face au plan, le compte dans le vert, les budgets à recaler.
// Vérifier avec le compte : le solde du compte courant le 1er de chaque mois, facultatif.
const solde = d => (F.soldes || {})[d];
function verifHTML(m, b, e) {
  const s0 = solde(m.start), s1 = solde(m.next), nm = nomMois(m.next);
  const btn = (d, l) => `<button class="btn ghost sm" data-act="solde" data-d="${d}">${l}</button>`;
  if (s1 == null) return `<h4>Vérifier avec mon compte</h4><p class="soft small">Facultatif. Indiquez le solde de votre compte courant au 1er ${nm} (l'historique de votre banque le donne)${s0 == null ? ` : la vérification commencera au point ${deMois(m.next)}` : ''}.</p><div class="row">${btn(m.next, `Mon solde au 1er ${nm}`)}</div>`;
  if (s0 == null) return `<p class="soft small">Solde au 1er ${nm} noté : ${money(s1, '', true)}. La vérification commencera au point ${deMois(m.next)}. ${btn(m.next, 'Modifier')}</p>`;
  const v = B.verifCompte({ sDebut: s0, sFin: s1, rev: b.rev, entrees: b.entrees, prel: prelReels(m) - ecartsPrel(m), epargne: e.fait, depenses: b.depenses + b.epExtra });
  const sg = x => `${x >= 0 ? '+' : '−'}${eu(Math.abs(x), true)}`;
  return `<h4>Vérifier avec mon compte</h4><dl class="calc"><div><dt>Sur votre compte<small>${money(s0, '', true)} le 1er ${nomMois(m.start)}, ${money(s1, '', true)} le 1er ${nm}</small></dt><dd>${sg(v.reel)}</dd></div><div><dt>D'après l'appli<small>rentrées, moins prélèvements, épargne faite et dépenses notées</small></dt><dd>${sg(v.attendu)}</dd></div></dl>
${v.colle ? '<p class="small">✓ Ça colle : vos notes reflètent bien votre compte.</p>' : v.ecart < 0 ? `<p class="small"><b>${eu(-v.ecart, true)} sont sortis sans être notés</b>, ou un débit du mois d'avant est passé ce mois-ci. Le plus simple : une capture de votre banque pour retrouver les lignes.</p><div class="row"><button class="btn ghost sm" data-act="ecartadd" data-m="${m.start}" data-v="${-v.ecart}">Ajouter ${eu(-v.ecart, true)} de dépenses non notées</button></div>` : `<p class="small"><b>${eu(v.ecart, true)} de plus que prévu sur le compte</b> : une dépense notée pas encore débitée (chèque, carte à débit différé) ou une rentrée non notée.</p>`}
<p class="soft small">On suppose que votre épargne et vos provisions sont sur d'autres comptes. ${btn(m.next, 'Corriger un solde')}</p>`;
}
function soldeSheet() {
  return simpleSheet(`Solde au 1er ${nomMois(sheet.d)}`, `<p class="soft">Le solde de votre compte courant ce jour-là, tel que l'affiche votre banque.</p><label>Solde<span class="amt"><input inputmode="decimal" data-f="sheet.m" value="${esc(sheet.m || '')}" placeholder="1 250"><b>€</b></span></label><div class="pills"><button class="pill" data-act="soldeneg" aria-pressed="${!!sheet.neg}">À découvert (solde négatif)</button></div>${sheet.err ? `<p class="err">${sheet.err}</p>` : ''}`,
    '<div class="row"><button class="btn sm" data-act="soldesave">Enregistrer</button></div>');
}
function pointCard() {
  const m = moisComplets(1)[0]; if (!m) return '';
  const P = points()[m.start] || {}; if (P.fait) return '';
  const b = bilanMois(m), e = epBilan(m), prevu = b.budget + b.entrees, dep = b.depenses + b.epExtra;
  const enDefi = [...defisDe(m.start), ...defisDe(B.moisSuivant(m.start))].filter(D => D.type !== 'tag').map(D => D.cat);
  const lst = B.ajustements(OPS.filter(B.estNotee), F.reglages.budgetsCat || {}, moisComplets(3), VIECATS).filter(a => !(enDefi.includes(a.k) && a.prop > a.bud));
  return `<section class="card recal point"><div class="say">${MASCOT(b.reste >= 0 ? 'fiere' : 'etonnee', 'hm', b.reste >= 0 ? 'wave' : 'mouth')}<p><b>Le point ${deMois(m.start)}</b><br>${b.reste >= 0 ? `Vous êtes resté dans votre plan : ${eu(b.reste, true)} non dépensés.` : `Vous avez dépassé votre quotidien de ${eu(-b.reste, true)}.`}</p></div>
<dl class="calc"><div><dt>Quotidien prévu</dt><dd>${money(prevu, '', true)}</dd></div><div><dt>Noté dans l'appli</dt><dd>${money(dep, '', true)}</dd></div><div><dt>Épargne et placements</dt><dd>${e.prevu ? `${eu(e.fait, true)} sur ${eu(e.prevu, true)}` : 'rien de prévu'}</dd></div></dl>
${b.reste > 0 && !P.bonus ? `<p class="soft small">Ces ${eu(b.reste, true)} sont peut-être encore sur votre compte. Si vous les mettez de côté, dites-le : votre épargne grossit d'autant.</p><div class="row"><button class="btn ghost sm" data-act="ptbonus" data-m="${m.start}" data-v="${b.reste}">J'ai mis ${eu(b.reste, true)} de côté</button></div>` : ''}
${DEFIS ? defiPoint(m) : ''}
${B.profilVide(F.profil) ? '' : '<p class="soft small">Ce que vous m\'avez dit de vous a changé ? <button class="link" data-act="profil">Revoir mon profil</button></p>'}${verifHTML(m, b, e)}<p><b>Votre compte courant est-il dans le vert ?</b></p><div class="pills">${[[true, 'Oui'], [false, 'Non']].map(([v, l]) => `<button class="pill" data-act="ptvert" data-m="${m.start}" data-v="${v ? 1 : 0}" aria-pressed="${P.vert === v}">${l}</button>`).join('')}</div>
${P.vert === false ? '<p class="soft small">Ça arrive. Regardez dans l\'historique ce qui n\'a pas été noté, et revoyez les budgets ci-dessous : c\'est souvent un poste sous-estimé.</p>' : ''}
${lst.length ? `<h4>Vos budgets à revoir</h4><dl class="calc">${lst.map(a => { const c = B.CATS[a.k] || B.CATS.divers; return `<div><dt>${c.ic} ${VIELBL[a.k] || c.label}<small>${eu(a.dep, true)} dépensés pour ${a.bud ? `${eu(a.bud, true)} prévus` : 'aucun budget prévu'}${a.n > 1 ? ` · moyenne ${eu(a.moy, true)} sur ${a.n} mois` : ''}</small></dt><dd><b>${eu(a.prop, true)}</b><small class="moy">proposé</small></dd></div>`; }).join('')}</dl>
<p class="soft small">Garder un budget dépassé, c'est se fixer de faire mieux le mois qui vient. Le caler sur la réalité, c'est accepter de dépenser autant.</p>
<div class="row"><button class="btn gr sm" data-act="ptfin" data-m="${m.start}">Garder mes budgets</button><button class="btn ghost sm" data-act="ptfin" data-m="${m.start}" data-aj="1">Caler sur la réalité</button></div>` : `<div class="row"><button class="btn gr full" data-act="ptfin" data-m="${m.start}">Terminer le point</button></div>`}</section>`;
}

/* ---------- mois ---------- */
// Mois civils, du mois en cours au mois de l'inscription.
function moisPasses(n = 6) {
  const out = [], d = debutSuivi(); let st = B.debutMois(today());
  if (st < d) return out;
  for (let i = 0; i < n; i++) { out.push({ start: st, next: B.moisSuivant(st) }); if (st <= d) break; st = B.moisPrecedent(st); }
  return out;
}
// Mois complets depuis l'inscription, du plus récent au plus ancien.
const moisComplets = (n = 6) => moisPasses(n + 1).slice(1).filter(m => m.start >= debutSuivi());


/* ---------- visite guidée ---------- */
const GUIDE0 = [
  { e: 'clin-doeil', p: 'point', t: 'Ce que Pépite va faire pour vous', b: `<ol class="steps"><li><b>Vous dire chaque jour où vous en êtes</b> : ce qui vous reste pour le mois, et si vous allez trop vite.</li><li><b>Faire baisser vos dépenses</b>, un poste à la fois : les courses, les repas du midi, les habits des enfants…</li><li><b>Transformer ces économies en épargne</b> : vous fixez un objectif, l'appli vous dit combien il manque et où le trouver.</li></ol><p class="soft small">Sans connexion à votre banque : vous gardez la main sur tout.</p>` },
  { e: 'contente', p: 'rest', t: '1. Vous décrivez votre foyer, une fois', b: `<p>Dans <b>Mon plan</b>, de haut en bas :</p><div class="formula">ce qui rentre<br><span>−</span> ce qui part tout seul<br><span>−</span> votre quotidien<br><span>=</span> ce qu'il vous reste</div><p>Avec ce qui reste, vous décidez vos <b>placements</b>, votre <b>épargne de précaution</b> et vos <b>provisions</b> (vacances, Noël…).</p><p class="soft small">L'appli vous fait aussitôt un diagnostic : ce qui va, ce qui ne va pas, et par où commencer.</p>` },
  { e: 'fiere', p: 'wave', t: '2. Chaque jour, dix secondes', b: `<p>Vous notez ce que vous payez vous-même avec le bouton <b>+</b>. Les prélèvements, eux, ne se notent pas : ils sont déjà dans le plan.</p><p>En retour, l'accueil vous dit <b>ce qui vous reste</b> jusqu'à la fin du mois. La barre montre ce que vous avez dépensé, le trait où vous en êtes du mois : <b>restez derrière le trait</b>.</p><p class="soft small">Pressé ? Une fois par semaine, une capture d'écran de votre banque suffit : l'appli lit les opérations pour vous. Une grosse course fait avancer la barre d'un coup : c'est normal, elle couvre plusieurs jours.</p>` },
  { e: 'ravie', p: 'coin', t: '3. Chaque mois, un défi', b: `<p>L'appli repère le poste où l'effort rapporte le plus, ou vous choisissez le vôtre. Une petite marche à chaque fois. Par exemple :</p><div class="formula">Courses : 1 000 € <span>→</span> 930 €<br>Repas du midi : 6 gamelles au lieu de 6 repas à 17 €<br><span>=</span> environ 150 € de gagnés par mois</div><p class="soft small">Vous choisissez deux ou trois astuces à tester, et vous les cochez quand vous les appliquez.</p>` },
  { e: 'fiere', p: 'wave', t: '4. Le 1er, le point du mois', b: `<p>En deux minutes, l'appli compare ce que vous avez dépensé à votre plan.</p><ol class="steps"><li><b>De l'argent non dépensé ?</b> Il part sur votre épargne en un geste.</li><li><b>Un budget a débordé ?</b> On le garde pour faire mieux, ou on le cale sur la réalité : c'est vous qui choisissez.</li><li><b>Votre santé financière</b> se met à jour : les feux passent au vert, un à un.</li></ol>` },
  { e: 'contente', p: 'rest', t: 'Au bout d\'un an', b: `<div class="formula">150 € gagnés par mois<br><span>×</span> 12 mois<br><span>=</span> 1 800 € mis de côté</div><p>Votre épargne de précaution est remplie, vos placements avancent, et vous savez exactement où va votre argent.</p><p class="soft small">Exemple : chaque foyer avance à son rythme. <b>Mes progrès</b> vous montre l'escalier et vos pépites en chemin.</p>` }
];
const GUIDE = GUIDE0.filter(g => DEFIS || !/un défi/.test(g.t));
function guideSheet() {
  const i = sheet.i || 0, g = GUIDE[i], last = i === GUIDE.length - 1;
  return `<div class="sheet guide"><header><small class="soft">${i + 1} sur ${GUIDE.length}</small><button class="iconbtn" data-act="guideend" aria-label="Fermer">✕</button></header>
<div class="gh">${MASCOT(g.e, 'xl', g.p, 'wide')}<h3>${g.t}</h3></div>${g.b}
<div class="dots">${GUIDE.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div>
<div class="row">${i ? '<button class="btn ghost" data-act="guideprev">Retour</button>' : ''}<button class="btn ${last ? 'gr' : ''}" data-act="${last ? 'guideend' : 'guidenext'}">${last ? 'C\'est compris' : 'Suivant'}</button></div></div>`;
}
function maybeGuide() { if (!sheet && unlocked && F && ls.get('pb-guide6', '') !== '1') sheet = { t: 'guide', i: 0 }; }

/* ---------- toast ---------- */
function flash(msg, small = '', undo = null) {
  toast = { msg, small, undo }; clearTimeout(toastT);
  toastT = setTimeout(() => { toast = null; render(); }, undo ? 5000 : 2600);
  render();
}

/* ---------- vues ---------- */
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
  const C = commun();
  return `<header class="topbar"><div class="brand">${LOGO}</div>
<button class="iconbtn" data-act="discret" aria-label="${discret ? 'Afficher les montants' : 'Masquer les montants'}" aria-pressed="${discret}">${discret ? I.eyeoff : I.eye}</button></header>${C ? `<div class="espaces" role="tablist"><button data-act="espace" data-v="${C.id}" aria-pressed="${fid() === C.id}">👥 Commun</button><button data-act="espace" data-v="${persoId()}" aria-pressed="${fid() === persoId()}">🔒 Perso</button></div>` : ''}`;
}
function tabbar() {
  const t = (v, ic, l) => `<button data-act="go" data-v="${v}" aria-current="${view === v || (v === 'escalier' && view === 'pepites') || (v === 'home' && view === 'hist') || (v === 'plan' && (view === 'diag' || view === 'objectif')) ? 'page' : 'false'}">${ic}<span>${l}</span></button>`;
  return `<nav class="tabbar"><div>${t('home', I.home, 'Aujourd\'hui')}${t('plan', I.list, 'Mon plan')}<button class="fab" data-act="add" aria-label="Noter une dépense">${I.plus}</button>${t('escalier', I.stairs, 'Mes progrès')}${t('reglages', I.gear, 'Réglages')}</div></nav>`;
}
const catLbl = o => o.categorie === 'ajustement' ? B.CAT_AJUST : o.sens === 'epargne' ? B.CAT_EPARGNE : o.sens === 'entree' ? (B.CATS_IN[o.categorie] || B.CATS_IN.autre) : (B.CATS[o.categorie] || B.CATS.divers);
function opRow(o) {
  const c = catLbl(o), sign = o.sens === 'entree' ? '+' : '−';
  return `<button class="op" data-act="editop" data-id="${o.id}"><span class="cic">${c.ic}</span><span class="opt"><b>${esc(o.note && o.recurrenceId ? o.note : c.label)}</b><small>${o.note && !o.recurrenceId ? esc(o.note) : dShort(o.date)}${o.via === 'auto' ? ' · automatique' : o.recurrenceId ? ' · régulier' : ''}${enCommun() && o.auteur ? ` · ${esc(nomDe(o.auteur))}` : ''}${o.defi ? ' · 🎯' : ''}${o.provision ? ` · payé avec ${o.provision === 'precaution' ? 'l\'épargne de précaution' : esc(RECS.find(r => r.id === o.provision)?.libelle || 'une provision')}` : ''}</small></span><span class="opm ${o.sens === 'entree' ? 'g' : ''}">${sign}${money(o.montant)}</span></button>`;
}

function rythme(c) {
  const jm = B.diffDays(c.start, c.next), ecoule = jm - c.jours + 1, prevu = c.budget + c.entrees, dep = c.depenses + c.epExtra;
  const attendu = Math.round(prevu * ecoule / jm);
  return { jm, ecoule, prevu, dep, attendu, ecart: dep - attendu, pct: prevu > 0 ? Math.min(100, Math.round(dep / prevu * 100)) : 100, temps: Math.round(ecoule / jm * 100) };
}
const AVC = { plan: 'Plan', decouvert: 'Découvert', endettement: 'Crédits', coussin: 'Précaution', ordre: 'Étapes', epargne: 'Épargne', logement: 'Logement', essentiels: 'Essentiels', plaisir: 'Plaisir', crypto: 'Crypto', diversif: 'Répartition' };
function santeJour(c, ry) {
  const d = avisData(), x = d.x.filter(i => i.niv);
  const mois = c.reste < 0 ? 'rouge' : ry.prevu > 0 && ry.ecart > ry.prevu * 0.1 ? 'orange' : 'vert';
  const tous = [{ id: 'mois', niv: mois }, ...x], v = tous.filter(i => i.niv === 'vert').length;
  return `<button class="sfmini" data-act="diag" aria-label="Voir mon diagnostic"><span class="dots">${tous.map(i => `<i class="${i.niv}"></i>`).join('')}</span><span>${v} au vert sur ${tous.length}</span>${I.chev}</button>`;
}
function heroState(c) {
  const last = OPS.find(o => o.sens === 'sortie' && B.estNotee(o));
  const z = (F.jours0 || []).slice().sort().at(-1), lastD = [last?.date, z].filter(Boolean).sort().at(-1);
  const sansSaisie = lastD ? B.diffDays(lastD, today()) : B.diffDays(debutSuivi(), today());
  const mois = nomMois(c.start), debutJ = B.parse(debutSuivi()).getDate();
  if (c.budget + c.entrees <= 0) return { e: 'etonnee', p: 'mouth', btn: 'plan', txt: `Votre plan ne laisse rien pour le quotidien : ce qui part tout seul et ce que vous mettez de côté dépassent ce qui rentre. Rééquilibrez-le dans Mon plan.` };
  const libre = B.revenusMensuels(RECS) - prelMois() - VIECATS.reduce((x, k) => x + ((F.reglages.budgetsCat || {})[k] || 0), 0) - epPlan();
  if (c.reste < 0 && libre < 0) return { e: 'etonnee', p: 'mouth', btn: 'plan', txt: `Votre plan met de côté ${eu(-libre, true)} de plus par mois que ce qui reste après votre quotidien. Du coup, il reste peu pour vos dépenses. Revoyez un montant dans Mon plan.` };
  if (c.reste < 0) return { e: 'inquiete', p: 'bite', txt: `Vous avez dépensé ${eu(-c.reste, true)} de plus que votre quotidien prévu pour ${mois} (${eu(c.budget + c.entrees, true)}). On lève le pied jusqu'à la fin du mois ?` };
  if (c.part < 1 && B.diffDays(debutSuivi(), today()) < 14) return { e: 'clin-doeil', p: 'point', txt: `Bienvenue ! ${cap(mois)} était déjà entamé : votre quotidien est compté à partir du ${debutJ}, soit ${eu(c.budget, true)} pour ${Math.round(c.part * B.diffDays(c.start, c.next))} jours.` };
  if (sansSaisie >= 3) return { e: 'endormie', txt: `Pas de dépense notée depuis ${sansSaisie} jours. Un petit rattrapage ?` };
  const ry = rythme(c);
  if (ry.prevu > 0 && ry.ecart > ry.prevu * 0.1) return { e: 'inquiete', txt: `Vous dépensez plus vite que prévu : ${eu(ry.ecart, true)} de plus qu'à ce stade du mois. Levez le pied sur les sorties et les achats.` };
  if (ry.prevu > 0 && ry.ecart > 0) return { e: 'etonnee', p: 'mouth', txt: `Un peu en avance sur le prévu (${eu(ry.ecart, true)}). Rien d'inquiétant si c'était une grosse course : elle vous couvre pour plusieurs jours.` };
  const sr = B.serieActuelle(OPS, today(), F.jours0 || []);
  if (sr >= 3) return { e: 'fiere', p: 'rest', txt: `${sr} jours d'affilée à noter vos dépenses. Continuez !` };
  const top = B.priorites(avisData().x, 1, prioBoost())[0];
  if (top) return { e: 'clin-doeil', p: 'point', txt: `${ry.ecart < 0 ? 'Dans le rythme ce mois-ci.' : 'Pile dans le rythme ce mois-ci.'} À travailler en priorité : ${prioTxt(top)}.` };
  return { e: 'contente', p: ls.get('pb-wave', '') === today() ? 'rest' : 'wave', txt: ry.ecart < -ry.prevu * 0.05 ? `Dans le rythme, avec ${eu(-ry.ecart, true)} d'avance sur le prévu.` : 'Pile dans le rythme de votre plan.' };
}
// Premiers pas : les gestes de base, cochés tout seuls, pendant les trois premières semaines.
function premiersPas(c) {
  if (ls.get('pb-pp-off', '') || B.diffDays(debutSuivi(), today()) > 21) return '';
  const dep = OPS.some(o => o.sens === 'sortie' && B.estNotee(o) && o.date >= debutSuivi());
  const aCocher = lignesEp().filter(r => !isAuto(r));
  const st = [
    ['Votre plan est prêt', 'Ce qui rentre, ce qui part tout seul, ce qui reste : tout est dans l\'onglet Mon plan.', true, 'plan'],
    ...(enRodage() ? [] : [['Comprenez ce qu\'il vous reste', 'Touchez le montant en haut : l\'appli vous montre le calcul, ligne par ligne.', !!ls.get('pb-calcvu', ''), 'calc']]),
    ['Notez votre première dépense', 'Avec le bouton +. Courses, plein, resto : tout ce que vous payez vous-même. Les prélèvements, eux, ne se notent pas.', dep, 'add'],
    ...(lignesEp().length ? [[aCocher.length ? 'Cochez votre épargne quand elle est faite' : 'Votre épargne part toute seule', aCocher.length ? 'Elle apparaît dans « À cocher » le jour prévu. Un geste, et elle est comptée.' : 'Vos placements sont automatiques : rien à faire chaque mois.', !aCocher.length || epCoches().length > 0, null]] : []),
    ['Notez 3 jours de suite', 'Même les jours sans dépense : un geste suffit. C\'est l\'habitude qui fait tout.', B.serieMax(OPS, F.jours0 || []) >= 3, null]
  ];
  const n = st.filter(x => x[2]).length;
  if (n === st.length) return '';
  return `<section class="card pp"><h3>Vos premiers pas <small>${n} sur ${st.length}</small></h3>${st.map(([t, sub, ok, act]) => `<div class="ppl${ok ? ' ok' : ''}"><span class="ppc">${ok ? '✓' : ''}</span><span><b>${t}</b><small>${sub}</small></span>${!ok && act ? `<button class="btn sm" data-act="${act === 'plan' ? 'go' : act}" ${act === 'plan' ? 'data-v="plan"' : ''}>${act === 'calc' ? 'Voir' : act === 'add' ? 'Noter' : 'Ouvrir'}</button>` : ''}</div>`).join('')}
<button class="link" data-act="ppoff">Masquer</button></section>`;
}
// Ce qu'il y a à cocher : l'épargne du mois, et ce qu'on règle soi-même (argent de poche).
function todoCard() {
  const due = B.pending(RECS.filter(r => r.sens === 'sortie' && !isAuto(r)), OPS, B.moisPrecedent(B.debutMois(today())), B.moisSuivant(today()), B.depuisOf(F)).filter(x => x.d <= today() && x.d >= debutSuivi());
  const items = [];
  for (const x of due.slice(0, 6)) items.push(`<div class="todo"><span class="cic">${(B.CATS[x.r.categorie] || B.CATS.divers).ic}</span><span class="opt"><b>${esc(x.r.libelle)}</b><small>${B.estEpargne(x.r) ? `${B.CATS[x.r.categorie].label} · ` : ''}${eu(x.r.montant)} · ${dShort(x.d)} · <button class="link" data-act="occedit" data-r="${x.r.id}" data-d="${x.d}">${B.estEpargne(x.r) ? 'autre montant' : 'modifier'}</button></small></span><button class="btn gr sm" data-act="occok" data-r="${x.r.id}" data-d="${x.d}">C'est fait</button></div>`);
  { const m = moisDe(B.debutMois(today())), aj = ajustEp(m); if (aj && lignesEp().length) items.unshift(`<p class="small aj">💡 Ce mois-ci, mettez <b>${eu(Math.abs(aj), true)} ${aj < 0 ? 'de moins' : 'de plus'}</b> de côté que d'habitude (${aj < 0 ? 'mois chargé' : 'rattrapage du mois chargé'}).</p>`); }
  return items.length ? `<section class="card"><h3>À cocher</h3>${items.join('')}</section>` : '';
}
// Le quotidien du mois, poste par poste : dépensé, budget, moyenne.
function quotCard(c) {
  const bc = F.reglages.budgetsCat || {}, moy = moyennes() || {}, by = {}, tps = rythme(c).temps;
  const dep = c.part < 1 ? debutSuivi() : c.start, k1 = v => Math.round(v * c.part / 100) * 100;
  for (const o of OPS) if (o.date >= dep && o.date < c.next && o.sens === 'sortie' && B.estNotee(o)) by[o.categorie] = (by[o.categorie] || 0) + o.montant;
  const imp = by.imprevu || 0; delete by.imprevu;
  for (const k of Object.keys(bc)) if (bc[k] && !(k in by)) by[k] = 0;
  const alerte = ([k, v]) => { const b = bc[k] ? Math.round(bc[k] * c.part / 100) * 100 : 0; return b && v > b ? 2 : b && v > b * tps / 100 + b * 0.1 ? 1 : 0; };
  const rows0 = Object.entries(by).sort((a, b) => alerte(b) - alerte(a) || (bc[b[0]] || b[1]) - (bc[a[0]] || a[1])), nAl = Math.max(4, rows0.filter(r => alerte(r)).length), rows = quotAll ? rows0 : rows0.slice(0, nAl);
  if (!rows.length && !imp) return '';
  return `<section class="card"><h3>Mon quotidien ${deMois(c.start)}</h3><p class="soft small">Dépensé face au budget ; le trait, c'est aujourd'hui.</p>${rows.map(([k, v]) => { const cat = B.CATS[k] || B.CATS.divers, bud = bc[k] ? k1(bc[k]) : 0, ov = bud && v > bud;
    const vite = bud && v > bud * tps / 100 + bud * 0.1;
    return `<div class="poste"><div class="envh"><b>${cat.ic} ${VIELBL[k] || cat.label}</b><span>${money(v, '', true)}${bud ? ` <small>/ ${eu(bud, true)}</small>` : ''}</span></div>${bud ? `<div class="gauge trait${ov ? ' over' : vite ? ' vite' : ''}" style="--c:var(--blue)"><i style="width:${Math.min(100, Math.round(v / bud * 100))}%"></i><em style="left:${tps}%"></em></div><small class="moy">${ov ? `dépassé de ${eu(v - bud, true)}` : `reste ${eu(bud - v, true)}`}${vite && !ov ? ' · en avance sur le mois' : ''}${moy[k] != null ? ` · moyenne ${eu(moy[k], true)}` : ''}</small>` : moy[k] != null ? `<small class="moy">moyenne ${eu(moy[k], true)} par mois</small>` : ''}</div>`; }).join('')}
${rows0.length > rows.length ? `<button class="link more" data-act="quotall">Voir les ${rows0.length - rows.length} autres postes</button>` : quotAll && rows0.length > 4 ? '<button class="link more" data-act="quotall">Replier</button>' : ''}${imp ? `<div class="poste"><div class="envh"><b>⚡ Imprévus</b><span>${money(imp, '', true)}</span></div><small class="moy">Hors budgets : ils pèsent sur le mois, pas sur un poste.</small></div>` : ''}${quiLigne(c)}<p class="soft small">Total noté : ${eu(c.depenses, true)}. <button class="link" data-act="quot">Modifier mes budgets</button></p></section>`;
}
// Jours sans saisie : on propose de les déclarer « sans dépense » pour garder la série.
// Premiers jours du suivi : ce qui commence, et ce qui ne compte pas (les essais du rodage).
const essais = () => OPS.filter(o => o.date < debutSuivi() && !o.recurrenceId && !o.provision && B.estNotee(o));
function departCard() {
  const d = debutSuivi(), n = B.diffDays(d, today());
  if (n < 0 || n > 3 || ls.get('pb-dep-' + d, '')) return '';
  const E = essais(), m = nomMois(d);
  return `<section class="card depart"><div class="say">${MASCOT('fiere', 'hm', 'wave')}<p><b>${n ? `Le suivi a commencé le 1er ${m}.` : `C'est parti pour ${m} !`}</b><br>${n ? 'C\'est votre mois de référence : chaque dépense notée depuis le 1er compte.' : 'À partir d\'aujourd\'hui, chaque dépense notée compte.'}${E.length ? ` Vos ${E.length > 1 ? `${E.length} essais` : 'essai'} d'avant le 1er ne ${E.length > 1 ? 'comptent' : 'compte'} pas : ${E.length > 1 ? 'ils restent' : 'il reste'} visible${E.length > 1 ? 's' : ''} dans l'historique.` : ''}</p></div>
${solde(d) == null ? `<p class="soft small">Facultatif : notez le solde de votre compte courant ce 1er ${m}. Au prochain point, l'appli vérifiera que vos notes collent à votre compte.</p>` : ''}<div class="row"><button class="btn sm" data-act="depok">Compris</button>${solde(d) == null ? `<button class="btn ghost sm" data-act="solde" data-d="${d}">Mon solde au 1er</button>` : ''}${E.length ? `<button class="btn ghost sm" data-act="essaisdel">${arm === 'essaisdel' ? 'Confirmer l\'effacement' : 'Effacer mes essais'}</button>` : ''}</div></section>`;
}
function zeroCard() {
  const notes = new Set(OPS.filter(o => !o.recurrenceId && o.categorie !== 'ajustement' && o.sens !== 'epargne').map(o => o.date).concat(F.jours0 || []));
  const debut = debutSuivi(); // jamais de question sur un jour d'avant le suivi
  const j = [B.addDays(today(), -1), today()].filter(d => d >= debut && !notes.has(d));
  if (!j.length) return '';
  const lbl = d => d === today() ? 'aujourd\'hui' : 'hier';
  return `<section class="card zero"><p><b>Rien dépensé ${j.map(lbl).join(' ni ')} ?</b> Dites-le en un geste : votre série de jours continue.</p><div class="row">${j.map(d => `<button class="btn ghost sm" data-act="zero" data-d="${d}">Rien ${lbl(d)}</button>`).join('')}</div></section>`;
}
// Les prochaines semaines, pour se projeter quel que soit le jour d'inscription.
function calendrierHTML(dep, btns = false) {
  const t = today(), avant = dep > t, p1 = avant ? B.moisSuivant(dep) : B.moisSuivant(B.debutMois(t));
  const L = avant ? [
    [`Jusqu'à fin ${nomMois(t)}`, 'Le rodage', 'Vérifiez votre plan et entraînez-vous à noter : ça ne compte pas encore.', btns ? '<div class="row"><button class="btn sm" data-act="go" data-v="plan">Vérifier mon plan</button><button class="btn ghost sm" data-act="add">Noter</button></div>' : ''],
    [`1er ${nomMois(dep)}`, 'Le suivi démarre', 'Chaque dépense notée compte. L\'accueil vous dit ce qui vous reste pour le mois, et si vous allez trop vite.', ''],
    [`1er ${nomMois(p1)}`, 'Votre premier point du mois', 'Deux minutes : votre épargne est-elle faite, vos budgets tenus ? Ils se calent sur vos vraies dépenses.', '']
  ] : [
    ['Aujourd\'hui', 'Rattrapez le début du mois', `Notez ce que vous avez déjà dépensé depuis le 1er ${nomMois(dep)}, ou importez une capture de votre banque.`, btns ? '<div class="row"><button class="btn sm" data-act="add">Noter</button></div>' : ''],
    ['Chaque jour', 'Dix secondes', 'Notez ce que vous payez vous-même. L\'accueil vous dit ce qui vous reste, et si vous allez trop vite.', ''],
    [`1er ${nomMois(p1)}`, 'Votre premier point du mois', 'Deux minutes : votre épargne est-elle faite, vos budgets tenus ? Ils se calent sur vos vraies dépenses.', '']
  ];
  L.push(['Ensuite', 'Chaque mois, une marche', 'Des feux qui passent au vert, et votre objectif d\'épargne qui se rapproche.', '']);
  return `<div class="cal">${L.map(([d, ti, tx, b], i) => `<div class="cl${i === 0 ? ' now' : ''}"><span class="cld">${d}</span><div><b>${ti}</b><p>${tx}</p>${b}</div></div>`).join('')}</div>`;
}
// Avant le 1er : on règle son plan et on prend le pli de noter, sans que ça compte encore.
function rodageView() {
  const d = debutSuivi(), j = B.diffDays(today(), d), jm = B.diffDays(d, B.moisSuivant(d));
  const quot = B.revenusMensuels(RECS) - prelDuMois({ start: d, next: B.moisSuivant(d) }) - epPlan();
  const notees = OPS.filter(o => o.via !== 'auto' && B.estNotee(o));
  const bud = VIECATS.reduce((x, k) => x + ((F.reglages.budgetsCat || {})[k] || 0), 0), libre = quot - bud;
  return `${topbar()}<main class="view">
<section class="hero"><h3 class="htitle">Ma santé financière</h3>${(() => { const d0 = avisData(), x = d0.x.filter(i => i.niv), v = x.filter(i => i.niv === 'vert').length, top = B.priorites(d0.x, 1, prioBoost())[0];
  return `<div class="say">${MASCOT(top ? (top.niv === 'rouge' ? 'inquiete' : 'clin-doeil') : 'fiere', 'hm', top ? 'point' : 'wave')}<p>${top ? `À travailler d'abord : <b>${prioTxt(top)}</b>. ${avTxt('v', top, d0)}.` : 'Tout est au vert : votre budget respecte les repères courants.'}</p></div>
<button class="sfeux" data-act="diag" aria-label="Voir mon diagnostic">${x.map(i => `<span class="sf ${i.niv}"><i></i><small>${AVC[i.id]}</small></span>`).join('')}</button><button class="link sfl" data-act="diag">${v} au vert sur ${x.length} · voir mon diagnostic et quoi faire</button>`; })()}
<div class="cd"><span>📅 En <b>${nomMois(d)}</b>, vous aurez <b>${eu(quot, true)}</b> pour vivre${libre > 0 ? ` : votre quotidien (${eu(bud, true)}) et ${eu(libre, true)} encore libres` : ''}.</span><span>Le suivi démarre le 1er${j > 1 ? `, dans ${j} jours` : ', demain'}.</span></div></section>
<section class="card"><h3>Vos prochaines semaines</h3>${calendrierHTML(d, true)}</section>
${defiCard()}${accompCard()}
${installCard()}${todoCard()}
${notees.length ? `<section class="card"><h3>Vos essais</h3>${notees.slice(0, 5).map(opRow).join('')}<p class="soft small">Ils ne comptent pas encore dans votre budget.</p></section>` : ''}
<button class="link howto" data-act="guidego">Comment ça marche ?</button>
</main>${tabbar()}`;
}
function homeView() {
  if (enRodage()) return rodageView();
  const c = calc(), st = heroState(c), ry = rythme(c);
  if (st.p === 'wave') ls.set('pb-wave', today());
  const M = marches(), mc = marcheCourante(M), next = mc && mc.actions.find(a => !a.done);
  const fin = B.addDays(c.next, -1);
  return `${topbar()}<main class="view">
<section class="hero${c.reste < 0 ? ' neg' : ''}"><h3 class="htitle">Ma santé financière</h3><div class="say">${MASCOT(st.e, 'hm', st.p)}<p>${st.txt}</p></div>
${santeJour(c, ry)}
<button class="cdjb" data-act="calc" aria-expanded="${showCalc}"><span class="lbl">Il vous reste ce mois-ci</span><strong>${money(c.reste, 'cdj', true)}</strong><span class="lbl">sur ${eu(ry.prevu, true)} jusqu'au ${dLong(fin).replace(/^\w+ /, '')}${(() => { const bud = VIECATS.reduce((x, k) => x + ((F.reglages.budgetsCat || {})[k] || 0), 0), hb = ry.prevu - bud; return hb > 0 ? `, dont ${eu(hb, true)} encore libres` : ''; })()}${chargesNote(c).map(t => `<span class="lbl cn">${t}</span>`).join('')}</span>${showCalc ? '' : '<span class="tap">Touchez pour voir le calcul</span>'}</button>
<div class="pace"><div class="bar"><i class="${c.reste < 0 ? 'neg' : ry.ecart > ry.prevu * 0.1 ? 'over' : ''}" style="width:${ry.pct}%"></i><em style="left:${ry.temps}%"></em></div><small><b>${eu(ry.dep, true)} dépensés</b> · le trait, c'est aujourd'hui : ${ry.ecoule} jour${ry.ecoule > 1 ? 's' : ''} sur ${ry.jm}</small></div>${st.btn ? `<div class="row"><button class="btn sm" data-act="go" data-v="${st.btn}">Voir mon plan</button></div>` : ''}
${showCalc ? `<dl class="calc"><div><dt>Ce qui rentre</dt><dd class="g">+${money(c.rev, '', true)}</dd></div><div><dt>Ce qui part tout seul${(() => { const { delta, ecart } = chargesDuMois(c); return delta || ecart ? `<small>${eu(prelMois(), true)} un mois habituel${delta ? `, ${delta > 0 ? '+' : '−'}${eu(Math.abs(delta), true)} de charges trimestrielles ou annuelles` : ''}${ecart ? `, ${ecart > 0 ? '−' : '+'}${eu(Math.abs(ecart), true)} d'écart sur les montants réels` : ''}</small>` : ''; })()}</dt><dd>−${money(c.prel, '', true)}</dd></div><div><dt>Ce que vous mettez de côté</dt><dd>−${money(c.epargne, '', true)}</dd></div>${c.part < 1 ? `<div><dt>Pour le quotidien, depuis votre inscription<small>${cap(nomMois(c.start))} entamé : ${Math.round(c.part * B.diffDays(c.start, c.next))} jours sur ${B.diffDays(c.start, c.next)}, soit ${eu(c.plein, true)} × ${Math.round(c.part * B.diffDays(c.start, c.next))}/${B.diffDays(c.start, c.next)}</small></dt><dd>${money(c.budget, '', true)}</dd></div>` : `<div><dt><b>Pour le quotidien</b></dt><dd><b>${money(c.budget, '', true)}</b></dd></div>`}${c.entrees ? `<div><dt>Rentrées exceptionnelles</dt><dd class="g">+${money(c.entrees, '', true)}</dd></div>` : ''}<div><dt>${c.part < 1 ? 'Noté depuis votre inscription' : 'Noté depuis le 1er'}</dt><dd>−${money(c.depenses + c.epExtra, '', true)}</dd></div><div><dt><b>Il reste</b><small>jusqu'à la fin du mois, ${c.jours} jour${c.jours > 1 ? 's' : ''}</small></dt><dd><b>${money(c.reste, '', true)}</b></dd></div></dl><p class="soft small">Les prélèvements ne se notent pas : ils sont déjà dans votre plan. Notez tout le reste avec le bouton +.</p>` : ''}
</section>
${(() => { const F2 = [pointCard(), moisChargeCard(), todoCard(), departCard(), premiersPas(c), zeroCard(), installCard(), accompCard()].filter(Boolean); return F2.slice(0, 2).join('') + (F2.length > 2 ? (focusAll ? F2.slice(2).join('') + '<button class="link more" data-act="focusall">Replier</button>' : `<button class="link more" data-act="focusall">${F2.length - 2 > 1 ? `${F2.length - 2} autres choses à voir` : 'Une autre chose à voir'}</button>`) : ''); })()}
${defiCard()}
${quotCard(c)}
<section class="card"><h3>Dernières dépenses notées</h3>${OPS.filter(o => o.via !== 'auto').length ? OPS.filter(o => o.via !== 'auto').slice(0, 3).map(opRow).join('') + `<button class="link" data-act="go" data-v="hist">Tout l'historique</button>` : `<p class="soft">Rien pour l'instant. Touchez le bouton + pour noter votre première dépense.</p>`}</section>
<button class="link howto" data-act="guidego">Comment ça marche ?</button>
</main>${tabbar()}`;
}

/* ---------- mon plan ---------- */
const LOGRULE = 'Un crédit immobilier est une charge, qu\'il s\'agisse de votre résidence principale ou d\'un bien que vous louez : vous êtes engagé jusqu\'au bout. Les loyers que vous percevez vont dans « Ce qui rentre ».';
// Lignes d'épargne : nom, famille, automatique ou à cocher, montant.
const epLignes = L => L.filter(r => r.categorie !== 'provision').map(r => `<button class="op" data-act="recedit" data-id="${r.id}" data-b="plan"><span class="cic">${B.CATS[r.categorie].ic}</span><span class="opt"><b>${esc(r.libelle)}</b><small><span class="dot" style="background:${FAMCOL[r.categorie]}"></span>${B.CATS[r.categorie].label} · ${isAuto(r) ? 'automatique' : 'à cocher'}</small></span><span class="opm">${money(B.mensuel(r), '', true)}</span></button>`).join('');
// Bloc 2 : avec ce qui reste, ce que je place (et où) et ce que je garde en épargne de précaution.
function epSection(reste) {
  const L = lignesEp().sort((a, b) => B.mensuel(b) - B.mensuel(a)), tot = epPlan(), rev = B.revenusMensuels(RECS);
  const plac = L.filter(r => !B.FAMILLES[r.categorie].precaution && !B.FAMILLES[r.categorie].provision), prec = L.filter(r => B.FAMILLES[r.categorie].precaution), prov = L.filter(r => B.FAMILLES[r.categorie].provision);
  const sum = A => A.reduce((x, r) => x + B.mensuel(r), 0), libre = reste - tot;
  const fam = {}; for (const r of L) fam[r.categorie] = (fam[r.categorie] || 0) + B.mensuel(r);
  const pc = v => tot ? Math.round(v / tot * 100) : 0, perte = L.filter(r => B.FAMILLES[r.categorie].perte).reduce((x, r) => x + B.mensuel(r), 0);
  const cible = besoin() * (F.reglages.moisCoussin || 3);
  return `<section class="card ep"><h3>2. Ce que je veux mettre de côté</h3>
<p class="soft small">Il vous reste <b>${eu(reste, true)}</b> par mois. Décidez ce que vous voulez placer, garder en précaution et provisionner : c'est votre objectif, Pépite vous aide à le tenir.</p>
${objLigne()}
<h4>Mes placements <span class="iv">${money(sum(plac), '', true)}</span></h4>
${epLignes(plac) || '<p class="soft small">Bourse, assurance-vie, immobilier, crypto… C\'est vous qui choisissez : l\'appli ne recommande aucun placement.</p>'}
<button class="link" data-act="recnew" data-v="epargne" data-c="bourse">+ Ajouter un placement</button>
<h4>Mon épargne de précaution <span class="iv">${money(sum(prec), '', true)}</span></h4>
${epLignes(prec) || '<p class="soft small">Un livret disponible à tout moment, pour les imprévus. C\'est par là qu\'on commence.</p>'}
<button class="link" data-act="recnew" data-v="epargne" data-c="livret">+ Ajouter une épargne de précaution</button>
<h4>Mes provisions <span class="iv">${money(sum(prov), '', true)}</span></h4>
${prov.map(r => `<button class="op" data-act="recedit" data-id="${r.id}" data-b="plan"><span class="cic">🏖️</span><span class="opt"><b>${esc(r.libelle)}</b><small>cagnotte : ${eu(cagnotte(r.id), true)} · ${isAuto(r) ? 'automatique' : 'à cocher'}</small></span><span class="opm">${money(B.mensuel(r), '', true)}</span></button>`).join('') || '<p class="soft small">Vacances, Noël, entretien de la voiture… Mettez de côté chaque mois, puis payez avec : la dépense ne pèsera pas sur votre quotidien du mois.</p>'}
<button class="link" data-act="recnew" data-v="epargne" data-c="provision" data-l="Vacances">+ Ajouter une provision</button>
<button class="pl sub" data-act="epedit"><span><b>Déjà de côté</b><small>${cible ? `objectif : ${F.reglages.moisCoussin || 3} mois de dépenses essentielles, soit ${eu(cible, true)}` : 'en cas d\'imprévu'}</small></span><span class="iv">${money(epargne(), '', true)}</span>${I.chev}</button>
${libre >= 0 ? `<div class="pl total"><span><b>Encore libre</b><small>${libre > 0 ? 'Reste sur votre compte : vous pouvez le dépenser, ou le placer.' : 'Tout est réparti.'}</small></span><span class="iv">${money(libre, '', true)}</span></div>` : `<div class="pl total manque"><span><b>Il manque ${eu(-libre, true)} pour y arriver</b><small>Votre objectif dépasse ce qui reste après votre quotidien : la différence est à trouver dans vos budgets ou vos charges.</small></span><button class="btn gr sm" data-act="go" data-v="objectif">Y arriver</button></div>`}
${tot ? `<div class="rbar">${Object.entries(fam).map(([k, v]) => `<i style="flex:${v};background:${FAMCOL[k]}"></i>`).join('')}</div><p class="soft small">${pc(sum(prec))} % disponible à tout moment sans risque de perte, ${pc(perte)} % avec un risque de perte en capital.</p>` : ''}
<div class="row"><button class="btn ghost sm" data-act="familles">Les familles de placement</button></div></section>`;
}
function famillesSheet() {
  return simpleSheet('Les familles de placement', `<p class="soft">Des repères généraux pour comprendre où va votre argent. Ce n'est pas un conseil : chaque placement a ses propres règles.</p>
${B.EPARGNE_CATS.map(k => { const f = B.FAMILLES[k], c = B.CATS[k]; return `<div class="fam"><span class="cic" style="box-shadow:inset 0 -4px 0 ${FAMCOL[k]}">${c.ic}</span><div><b>${c.label}</b><small>${f.ex}</small><p>${cap(f.dispo)} · ${f.risque}.</p></div></div>`; }).join('')}
<p class="soft small">Pour choisir un placement adapté à votre situation, adressez-vous à un conseiller en investissements financiers (CIF) enregistré à l'Orias.</p>`);
}
function planView() {
  const R = F.reglages, rev = B.revenusMensuels(RECS), prel = prelMois();
  const bud = VIECATS.reduce((x, k) => x + ((R.budgetsCat || {})[k] || 0), 0), reste = rev - prel - bud;
  const row = (act, extra, t, sub, v) => `<button class="pl" data-act="${act}" ${extra}><span><b>${t}</b><small>${sub}</small></span><span class="iv">${v}</span>${I.chev}</button>`;
  return `${topbar()}<main class="view"><h2>Mon plan</h2>
<section class="card plan"><h3>1. Chaque mois</h3>
${row('recs', 'data-v="entree"', 'Ce qui rentre', 'Salaires, loyers perçus, allocations', `<span class="g">+${money(rev, '', true)}</span>`)}
${row('recs', 'data-v="sortie"', 'Ce qui part tout seul', 'Loyer ou crédit de la maison, énergie, assurances, abonnements…', `−${money(prel, '', true)}`)}${(() => { const t = today(), cm = { start: B.debutMois(t), next: B.moisSuivant(t) }, v = prelDuMois(cm); return v !== prel ? `<p class="soft small">${v > prel ? `En ${nomMois(t)}, ${eu(v, true)} comptés dans votre quotidien : une charge trimestrielle ou annuelle tombe ce mois-ci.` : `En ${nomMois(t)}, seulement ${eu(v, true)} comptés dans votre quotidien : vos charges trimestrielles ou annuelles ne tombent pas ce mois-ci.`}</p>` : ''; })()}
${row('quot', '', 'Ce qui va partir au cours du mois', 'Votre quotidien : courses, carburant, sorties…', `−${money(bud, '', true)}`)}
<div class="pl total"><span><b>Ce qu'il me reste</b><small>à placer et à mettre de côté</small></span><span class="iv ${reste < 0 ? 'neg' : ''}">${money(reste, '', true)}</span></div>
${reste < 0 ? '<p class="warn small">Vos dépenses dépassent vos revenus. Avant d\'épargner, revoyez ce qui part tout seul ou votre quotidien.</p>' : ''}</section>
${epSection(reste)}
<h4>3. Mon diagnostic</h4>
${diagCard(avisData())}
</main>${tabbar()}`;
}

function histView() {
  const tabs = `<div class="tabs2"><button data-act="htab" data-v="ops" aria-pressed="${histTab === 'ops'}">Opérations</button><button data-act="htab" data-v="bilans" aria-pressed="${histTab === 'bilans'}">Mois par mois</button></div>`;
  const back = '<button class="backlink" data-act="go" data-v="home">‹ Aujourd\'hui</button>';
  if (histTab === 'bilans') {
    const moy = moyennes(), bc = F.reglages.budgetsCat || {};
    const moyCard = moy ? `<section class="card"><h3>Mon quotidien en moyenne</h3><p class="soft small">Par mois, sur ${moy._n > 1 ? `vos ${moy._n} derniers mois complets` : 'votre dernier mois complet'}.</p><dl class="calc">${Object.entries(moy).filter(([k]) => k !== '_n').sort((a, b) => b[1] - a[1]).map(([k, v]) => { const c = B.CATS[k] || B.CATS.divers; return `<div><dt>${c.ic} ${VIELBL[k] || c.label}</dt><dd>${money(v, '', true)}${bc[k] ? `<small class="soft"> / ${eu(bc[k], true)} prévus</small>` : ''}</dd></div>`; }).join('')}</dl></section>` : `<section class="card"><h3>Mon quotidien en moyenne</h3><p class="soft">Disponible le 1er ${nomMois(moyDispo())}, après votre premier mois complet.${enRodage() ? ` Votre suivi démarre le 1er ${nomMois(debutSuivi())}.` : ''}</p></section>`;
    return `${topbar()}<main class="view">${back}<h2>Historique</h2>${tabs}${moyCard}${moisPasses().map((m, i) => { const b = i === 0 ? calc() : bilanMois(m), e = epBilan(m), P = points()[m.start] || {};
      return `<section class="card"><h3>${i === 0 ? `${cap(nomMois(m.start))} (en cours)` : cap(nomMois(m.start, true))}</h3>
<dl class="calc"><div><dt>Quotidien prévu${b.part < 1 ? '<small>mois entamé à l\'inscription</small>' : ''}</dt><dd>${money(b.budget + b.entrees, '', true)}</dd></div><div><dt>Noté</dt><dd>${money(b.depenses + b.epExtra, '', true)}</dd></div><div><dt>${b.reste >= 0 ? (i === 0 ? 'Reste' : 'Non dépensé') : 'Dépassement'}</dt><dd class="${b.reste >= 0 ? 'g' : ''}">${money(Math.abs(b.reste), '', true)}</dd></div><div><dt>Épargne et placements</dt><dd>${e.prevu ? `${money(e.fait, 'g', true)} <small class="soft">/ ${eu(e.prevu, true)}</small>` : '—'}</dd></div>${i ? `<div><dt>Compte dans le vert</dt><dd>${P.vert === true ? 'oui' : P.vert === false ? 'non' : '?'}</dd></div>` : ''}</dl></section>`; }).join('')}</main>${tabbar()}`;
  }
  const q = filt.q.trim().toLowerCase();
  const list = OPS.filter(o => o.via !== 'auto' && (!filt.qui || o.auteur === filt.qui) && (filt.env === 'tout' || o.sens === filt.env || (filt.env === 'epargne' && o.categorie === 'placement')) && (!q || (o.note || '').toLowerCase().includes(q) || catLbl(o).label.toLowerCase().includes(q)));
  const byDay = {};
  list.slice(0, 400).forEach(o => (byDay[o.date] = byDay[o.date] || []).push(o));
  const pills = [['tout', 'Tout'], ['sortie', 'Dépenses'], ['entree', 'Rentrées'], ['epargne', 'Épargne']].map(([k, l]) => `<button class="pill" data-act="fenv" data-v="${k}" aria-pressed="${filt.env === k}">${l}</button>`).join('');
  return `${topbar()}<main class="view">${back}<h2>Historique</h2>${tabs}
${impInput('📷 Importer une capture de ma banque', 'impbtn')}<input class="search" type="search" placeholder="Rechercher une note ou une catégorie" data-f="q" value="${esc(filt.q)}"><div class="pills">${pills}</div>${enCommun() ? `<div class="pills">${[['', 'Tout le monde'], ...F.membres.map(u => [u, nomDe(u)])].map(([k, l]) => `<button class="pill" data-act="fqui" data-v="${k}" aria-pressed="${filt.qui === k}">${esc(l)}</button>`).join('')}</div>` : ''}
${Object.keys(byDay).length ? Object.entries(byDay).map(([d, ops]) => { const tot = ops.reduce((x, o) => x + (o.sens === 'entree' ? o.montant : -o.montant), 0); return `<section class="day"><header><b>${dLong(d)}</b><span>${tot >= 0 ? '+' : '−'}${money(Math.abs(tot))}</span></header>${ops.map(opRow).join('')}</section>`; }).join('') : '<p class="soft nothing">Aucune opération.</p>'}
</main>${tabbar()}`;
}

function escalierView() {
  const M = marches(), mc = marcheCourante(M), bm = besoin(), ep = epargne();
  const fut = [[4, 'Les dettes chères'], [5, 'Les projets'], [6, 'Faire travailler son épargne']];
  return `${topbar()}<main class="view"><h2>Mes progrès</h2><p class="soft">L'escalier Pépite : six marches, de la fin du mois tendue à l'épargne qui travaille. Une à la fois.</p>
${DEFIS && gainsDefis() ? (() => { const n = tousDefis().filter(D => D.statut === 'reussi').length; return `<section class="card"><h3>🎯 Mes défis</h3><p>${n} défi${n > 1 ? 's' : ''} réussi${n > 1 ? 's' : ''} · <b>${eu(gainsDefis(), true)}</b> économisés</p></section>`; })() : ''}${pepCard()}<section class="card epcard"><div><small>Épargne disponible déclarée</small><b>${money(ep)}</b><small>${bm ? `soit ${(ep / bm).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} mois de dépenses essentielles` : ''}</small></div><button class="btn ghost sm" data-act="epedit">Mettre à jour</button></section>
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
  return `${topbar()}<main class="view"><button class="backlink" data-act="go" data-v="escalier">‹ Mes progrès</button><h2>Mes pépites</h2><p class="soft">${n} sur ${Object.keys(PEP).length}. Chaque pépite récompense une bonne habitude. Une pépite gagnée reste gagnée.</p>
${PEPS.map(([g, l]) => `<h4>${g}</h4><div class="pepgrid">${l.map(([id, , t, c]) => have[id] ? `<button class="pepc on" data-act="pepzoom" data-id="${id}">${pepSVG(id)}<b>${t}</b><small>${dShort(have[id])}</small></button>` : `<div class="pepc">${mystPep()}<b>${t}</b><small>${c}</small></div>`).join('')}</div>`).join('')}
</main>${tabbar()}`;
}

function reglagesView() {
  const R = F.reglages;
  const it = (act, t, s) => `<button class="item" data-act="${act}"><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>${I.chev}</button>`;
  return `${topbar()}<main class="view"><h2>Réglages</h2>
<p class="soft small">Vos revenus, prélèvements, budgets et objectif d'épargne se règlent dans <button class="link" data-act="go" data-v="plan">Mon plan</button>.</p>
<h4>Mon budget</h4>
${it('profil', 'Mes objectifs', (F.profil?.buts || []).length ? F.profil.buts.map(pfLbl).join(', ') : 'Ce que vous aimeriez')}
${it('foyer', 'Foyer commun', enCommun() ? F.membres.map(u => esc(nomDe(u))).join(', ') : 'À deux, chacun son compte : partager un foyer')}
${it('paie', 'Jour de paie', `Le ${R.jourPaie} du mois`)}
${it('mois', 'Taille de mon coussin', `${R.moisCoussin || 3} mois de dépenses essentielles`)}
<h4>Sur ce téléphone</h4>
<div class="item sw"><span><b>Mode discret</b><small>Montants floutés jusqu'au toucher</small></span><button class="tog" data-act="discret" aria-pressed="${discret}"><i></i></button></div>
<div class="item sw"><span><b>Thème sombre</b></span><button class="tog" data-act="theme" aria-pressed="${theme === 'dark'}"><i></i></button></div>
${it('pin', pinHash ? 'Code d\'accès activé' : 'Code d\'accès', pinHash ? 'Toucher pour le retirer' : 'Protéger l\'appli par un code à 4 chiffres')}
<div class="item"><span><b>Notifications</b><small>Rappel du soir et récap du dimanche : bientôt</small></span></div>
<h4>Mes données</h4>
${it('guidego', 'Comment ça marche ?', 'La visite guidée en six écrans')}
${it('avis', 'Donner mon avis', 'Une idée, un bug, une remarque')}
${it('csv', 'Exporter mon historique', 'Tableau CSV pour Excel ou Google Sheets')}
<div class="item sw"><span><b>Statistiques d'usage</b><small>Anonymes, pour améliorer l'appli</small></span><button class="tog" data-act="stats" aria-pressed="${!F.statsOff}"><i></i></button></div>
${it('privacy', 'Confidentialité', '')}
<button class="item danger" data-act="wipe"><span><b>${arm === 'wipe' ? 'Touchez encore pour tout effacer' : 'Supprimer mes données Pépite Épargne'}</b><small>${arm === 'wipe' ? 'Définitif : opérations, réglages, escalier' : 'Votre compte reste utilisable pour l\'appli enfants'}</small></span></button>
<h4>Compte</h4>
<div class="item"><span><b>${esc(user.email)}</b><small>Même compte que l'appli enfants C'est Pépite</small></span></div>
<div class="row"><button class="btn ghost full" data-act="logout">Se déconnecter</button></div>
<p class="soft small center">C'est Pépite Épargne ${VERSION}</p>
</main>${tabbar()}`;
}

function loginView() {
  const up = loginMode === 'up';
  return `<main class="view login"><div class="welcome">${MASCOT('contente', 'big', 'wave', 'wide')}<h1>${LOGO_WM}</h1><p class="lead">Votre budget au quotidien, puis votre épargne, sans connecter votre banque.</p></div>
<ul class="promise"><li>Chaque jour, ce qui vous reste pour le mois, et si vous allez trop vite</li><li>Un objectif d'épargne, et l'aide pour y arriver</li><li>Pas de connexion bancaire, pas de publicité, données en Europe</li></ul>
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
  const head = (t, p) => `<div class="obh">${MASCOT('clin-doeil', 'ob', 'point', 'wide')}<div><small>${s < 3 ? (commun() ? 'Mon espace perso' : 'Mon foyer') : s === 3 ? 'Mon épargne' : s === 4 ? 'Mes objectifs' : 'Mon plan'} · étape ${s + 1} sur 7</small><h2>${t}</h2><p class="soft">${p}</p></div></div><div class="dots">${[0, 1, 2, 3, 4, 5, 6].map(i => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</div>`;
  if (KIDS?.length && !ob.pocheAuto) { ob.pocheAuto = true; ob.kids = true; ob.ch.poche.on = true; ob.ch.poche.j = ob.jour; }
  const chLine = c => { const v = ob.ch[c.k];
    if (c.k === 'poche' && KIDS?.length) return `<div class="ch on"><label class="chk"><input type="checkbox" data-f="ob.ch.poche.on" ${v.on ? 'checked' : ''}><span>Argent de poche : <b>${eu(pocheMois())}</b> par mois</span></label>${v.on ? `<p class="soft small lien">Repris de C'est Pépite. Le montant se mettra à jour tout seul si vous changez une paie. Décochez un enfant pour l'exclure du calcul.</p><div class="lien">${kidsChecks('obpx')}</div><div class="chr"><label class="sm">Versé le<select data-f="ob.ch.poche.j">${Array.from({ length: 31 }, (_, i) => `<option ${String(i + 1) === v.j ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label></div>` : ''}</div>`;
    return `<div class="ch ${v.on ? 'on' : ''}"><label class="chk"><input type="checkbox" data-f="ob.ch.${c.k}.on" ${v.on ? 'checked' : ''}><span>${c.l}</span></label>${v.on ? `<div class="chr">${amt(`ch.${c.k}.m`, v.m)}<label class="sm">le<select data-f="ob.ch.${c.k}.j">${Array.from({ length: 31 }, (_, i) => `<option ${String(i + 1) === v.j ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label></div>` : ''}</div>`; };
  const amt = (f, v, ph = '0') => `<span class="amt"><input inputmode="decimal" data-f="ob.${f}" value="${esc(v)}" placeholder="${ph}"><b>€</b></span>`;
  let body = '';
  if (s === 0) body = head('Ce qui rentre', 'Commençons par ce qui rentre chaque mois. Des montants approximatifs suffisent, vous pourrez les ajuster.') +
    `<div class="card"><label>Salaire net mensuel${amt('paie', ob.paie)}</label><label>Versé le<select data-f="ob.jour">${Array.from({ length: 31 }, (_, i) => `<option ${String(i + 1) === ob.jour ? 'selected' : ''}>${i + 1}</option>`).join('')}</select><span class="soft small">du mois</span></label>
<label>Un second salaire dans le foyer ? (facultatif)${amt('paie2', ob.paie2)}</label>${ob.paie2 ? `<label>Versé le<select data-f="ob.jour2">${Array.from({ length: 31 }, (_, i) => `<option ${String(i + 1) === ob.jour2 ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>` : ''}</div>
<div class="card chlist"><h3>Autres rentrées régulières</h3><p class="soft small">Loyers perçus, allocations familiales, pension, rente… Tout ce qui arrive chaque mois.</p>
${ob.rin.map((x, i) => `<div class="ch on xtra"><div class="xh"><input data-f="ob.rin.${i}.l" value="${esc(x.l)}" placeholder="Nom (ex. loyer Pinel)" maxlength="60"><button class="iconbtn" data-act="obrdel" data-i="${i}" aria-label="Retirer">✕</button></div><div class="chr">${amt(`rin.${i}.m`, x.m)}<label class="sm">le<select data-f="ob.rin.${i}.j">${Array.from({ length: 31 }, (_, d) => `<option ${String(d + 1) === x.j ? 'selected' : ''}>${d + 1}</option>`).join('')}</select></label></div><select class="xcat" data-f="ob.rin.${i}.cat">${RCATS.map(k => `<option value="${k}" ${x.cat === k ? 'selected' : ''}>${B.CATS_IN[k].ic} ${B.CATS_IN[k].label}</option>`).join('')}</select></div>`).join('')}
<div class="pills">${[['loyers', 'Loyers perçus'], ['allocations', 'Allocations'], ['autre', 'Autre rentrée']].map(([k, l]) => `<button class="pill" data-act="obradd" data-c="${k}">+ ${l}</button>`).join('')}</div></div>`;
  if (s === 1) body = head('Ce qui part tout seul', 'Cochez ce qui est prélevé ou viré automatiquement chaque mois, avec le montant et le jour.') + RULE +
    `<div class="card chlist">${CHARGES.filter(c => !c.kid).map(chLine).join('')}
${ob.extra.map((x, i) => `<div class="ch on xtra"><div class="xh"><input data-f="ob.extra.${i}.l" value="${esc(x.l)}" placeholder="Nom (ex. second crédit immobilier)" maxlength="60"><button class="iconbtn" data-act="obxdel" data-i="${i}" aria-label="Retirer">✕</button></div><div class="chr">${amt(`extra.${i}.m`, x.m)}<label class="sm">le<select data-f="ob.extra.${i}.j">${Array.from({ length: 31 }, (_, d) => `<option ${String(d + 1) === x.j ? 'selected' : ''}>${d + 1}</option>`).join('')}</select></label></div><select class="xcat" data-f="ob.extra.${i}.cat">${XCATS.map(k => `<option value="${k}" ${x.cat === k ? 'selected' : ''}>${B.CATS[k].ic} ${B.CATS[k].label}</option>`).join('')}</select></div>`).join('')}
<button class="btn ghost sm full" data-act="obxadd">+ Ajouter une autre charge</button></div>
${ob.ch.logement?.on ? `<div class="card"><h3>Votre logement</h3><p class="soft small">Pour savoir si ce montant est un loyer ou un crédit : le taux d'endettement en dépend.</p><div class="pills">${LOGEMENTS.map(([k, l]) => `<button class="pill" data-act="oblg" data-v="${k}" aria-pressed="${ob.lg === k}">${l}</button>`).join('')}</div></div>` : ''}
<div class="card chlist"><label class="chk kidsq"><input type="checkbox" data-f="ob.kids" ${ob.kids ? 'checked' : ''}><span><b>J'ai des enfants à charge</b></span></label>${ob.kids ? CHARGES.filter(c => c.kid).map(chLine).join('') + '<p class="soft small">L\'argent de poche apparaîtra dans « À cocher » : vous le cocherez une fois donné.</p>' : ''}
<p class="soft small">Total : ${eu(fixes)} par mois${rev ? `, soit ${Math.round(fixes / rev * 100)} % de vos revenus` : ''}.</p></div>`;
  const dep0 = departDe(today());
  if (s === 6) body = head('C\'est parti', dep0 > today() ? `Votre suivi démarrera le 1er ${nomMois(dep0)} : un mois complet, c'est plus simple. Voici vos prochaines semaines.` : `Votre suivi commence au 1er ${nomMois(dep0)}. Voici vos prochaines semaines.`) + `<div class="card">${calendrierHTML(dep0)}</div>` +
    `<label class="chk"><input type="checkbox" data-f="ob.ok" ${ob.ok ? 'checked' : ''}><span>J'accepte la <button class="link" type="button" data-act="privacy">politique de confidentialité</button> de C'est Pépite Épargne.</span></label>`;
  if (s === 2) {
    const vieO = vcTotal(ob.vc);
    body = head('Votre quotidien', 'Ce que vous payez vous-même au fil du mois, en dehors des prélèvements de l\'étape 2. Une estimation suffit : l\'appli la corrigera avec vos dépenses réelles.') +
      `<div class="card">${vcInputs('ob.vc', ob.vc)}
<dl class="calc"><div><dt>Revenus</dt><dd>${eu(rev, true)}</dd></div><div><dt>Prélèvements</dt><dd>−${eu(fixes, true)}</dd></div><div><dt>Dépenses du quotidien</dt><dd>−${eu(vieO || 0, true)}</dd></div><div><dt><b>Reste chaque mois</b></dt><dd><b>${eu(rev - fixes - (vieO || 0), true)}</b></dd></div></dl></div>`;
  }
  if (s === 3) {
    const tot = ob.pl.reduce((x, l) => x + (parseEuro(l.m) || 0), 0), { rev, fixes } = obNums(), resteO = rev - fixes - (vcTotal(ob.vc) || 0);
    const LBL = { provision: 'Vacances', livret: 'Livret d\'épargne', assurancevie: 'Assurance-vie', bourse: 'PEA ou compte-titres', per: 'Épargne retraite', immolocatif: 'Crédit immobilier locatif', immoenligne: 'Immobilier en ligne', crypto: 'Crypto', epenfants: 'Épargne des enfants', placement: '' };
    body = head('Ce que vous faites de ce qui reste', `Il vous reste ${eu(resteO, true)} par mois. Indiquez ce que vous placez déjà, et où, et ce que vous gardez en épargne de précaution. C'est vous qui choisissez : l'appli ne recommande aucun placement.`) +
      `<div class="card chlist">${ob.pl.map((x, i) => `<div class="ch on xtra"><div class="xh"><input data-f="ob.pl.${i}.l" value="${esc(x.l)}" placeholder="Nom (ex. Livret A, PEA)" maxlength="60"><button class="iconbtn" data-act="obpdel" data-i="${i}" aria-label="Retirer">✕</button></div><div class="chr">${amt(`pl.${i}.m`, x.m)}<label class="sm">le<select data-f="ob.pl.${i}.j">${Array.from({ length: 31 }, (_, d) => `<option ${String(d + 1) === String(x.j) ? 'selected' : ''}>${d + 1}</option>`).join('')}</select></label></div><select class="xcat" data-f="ob.pl.${i}.cat">${B.EPARGNE_CATS.map(k => `<option value="${k}" ${x.cat === k ? 'selected' : ''}>${B.CATS[k].ic} ${B.CATS[k].label}</option>`).join('')}</select><label class="chk"><input type="checkbox" data-f="ob.pl.${i}.auto" ${x.auto ? 'checked' : ''}><span>Versé automatiquement (sinon, vous le cocherez chaque mois)</span></label></div>`).join('')}
<div class="pills">${B.EPARGNE_CATS.filter(k => k !== 'epenfants' || ob.kids).map(k => `<button class="pill" data-act="obpadd" data-c="${k}" data-l="${esc(LBL[k])}">+ ${k === 'placement' ? 'Autre' : LBL[k]}</button>`).join('')}</div>
<p class="soft small">Mis de côté : ${eu(tot, true)} par mois · encore libre : ${eu(resteO - tot, true)}. Rien pour l'instant ? Passez cette étape : le diagnostic vous dira par où commencer.</p></div>
<div class="card"><label>Épargne de précaution déjà disponible${amt('ep', ob.ep)}</label><p class="soft small">Livrets et comptes que vous pourriez utiliser en cas d'imprévu. Un montant global suffit. Sans l'épargne de vos enfants : elle leur appartient.</p></div>`;
  }
  if (s === 4) body = head('Ce que vous aimeriez', 'Un ou deux objectifs, en un geste. Rien n\'est obligatoire.') + profilForm(ob.pf);
  if (s === 5) {
    body = head('Votre diagnostic', 'Voici comment se répartit votre budget, comparé aux repères qu\'utilisent banques et conseillers, et ce qu\'il faudrait travailler en premier.') + obDiagHTML(obAvisData());
  }
  const can = s === 0 ? !!parseEuro(ob.paie) : true;
  return `<main class="view ob">${s === 0 ? installCard() : ''}${body}${ob.err ? `<p class="err">${esc(ob.err)}</p>` : ''}
<div class="row">${s ? '<button class="btn ghost" data-act="obback">Retour</button>' : ''}<button class="btn ${s === 6 ? 'gr' : ''}" data-act="obnext" ${can ? '' : 'disabled'}>${s === 6 ? 'Démarrer' : s === 4 ? 'Voir mon diagnostic' : 'Continuer'}</button></div>
${s === 0 ? `<div class="footlinks"><button class="link" data-act="logout">Changer de compte</button></div>` : ''}</main>`;
}

/* ---------- y arriver : ce que je veux mettre de côté (les lignes du bloc 2), l'écart avec ce qui reste, et où le trouver ---------- */
// Un seul calcul pour le plan, « Y arriver », l'accompagnement et le diagnostic : revenus − prélèvements − budgets du quotidien.
function objCalc() {
  const O = epPlan(); if (!O) return null;
  const bc = F.reglages.budgetsCat || {}, moy = moyennes();
  const quot = VIECATS.reduce((x, k) => x + (bc[k] || 0), 0);
  const b0 = F.reglages.base0 || {}, postes = B.DEFI_CATS.filter(cat => bc[cat]).map(cat => ({ cat, base: bc[cat], base0: b0[cat] }));
  const r = B.planObjectif({ objectif: O, rev: B.revenusMensuels(RECS), prel: prelMois(), quot, postes, prefere: B.catsProfil(pfActif()) });
  return { ...r, O, quot, moy, prov: lignesProv().reduce((x, l) => x + B.mensuel(l), 0) };
}
// Mis de côté un mois donné : lignes d'épargne faites, plus l'épargne notée à la main.
const misDeCote = m => epBilan(m).fait + OPS.reduce((x, o) => x + (o.sens === 'epargne' && o.date >= m.start && o.date < m.next ? o.montant : 0), 0);
function objLigne() {
  const c = objCalc(); if (!c) return '';
  return `<button class="pl sub obj${c.ecart ? ' manque' : ''}" data-act="go" data-v="objectif"><span><b>🎯 Mon objectif : ${eu(c.O, true)} par mois</b><small>${c.ecart ? `Il manque ${eu(c.ecart, true)} par mois : voir comment y arriver` : 'Votre plan le permet : il reste à le tenir'}</small></span>${I.chev}</button>`;
}
function objView() {
  const back = '<button class="backlink" data-act="go" data-v="plan">‹ Mon plan</button>', c = objCalc();
  if (!c) return `${topbar()}<main class="view">${back}<h2>Y arriver</h2><section class="hero"><div class="say">${MASCOT('clin-doeil', 'hm', 'point')}<p>Votre objectif, c'est ce que vous voulez mettre de côté chaque mois : placements, épargne de précaution et provisions. Ajoutez-les dans Mon plan, Pépite vous dira si c'est tenable et comment y arriver.</p></div><div class="row"><button class="btn" data-act="go" data-v="plan">Aller à Mon plan</button></div></section></main>${tabbar()}`;
  const libre = c.capacite, k = moisDefi(), D = defisDe(k), place = B.MAX_DEFIS - D.length;
  const mois = [...moisComplets(3)].reverse(), cur = moisPasses(1)[0];
  const msg = c.ecart ? `Pour mettre <b>${eu(c.O, true)}</b> de côté chaque mois, il manque <b>${eu(c.ecart, true)}</b>. ${c.manque ? 'Voici ce qu\'on peut trouver dans votre quotidien, et ce qu\'il faudra chercher ailleurs.' : 'Bonne nouvelle : votre quotidien peut les fournir.'}`
    : `Votre plan permet de mettre <b>${eu(c.O, true)}</b> de côté chaque mois. Il reste à le tenir : notez vos dépenses, cochez votre épargne quand elle est faite.`;
  return `${topbar()}<main class="view">${back}<h2>Y arriver</h2>
<section class="hero"><div class="say">${MASCOT(c.ecart ? (c.manque ? 'inquiete' : 'clin-doeil') : 'fiere', 'hm', c.ecart ? 'point' : 'wave')}<p>${msg}</p></div></section>
<section class="card"><h3>Le calcul</h3><dl class="calc"><div><dt>Ce qui rentre</dt><dd class="g">+${money(B.revenusMensuels(RECS), '', true)}</dd></div><div><dt>Ce qui part tout seul</dt><dd>−${money(prelMois(), '', true)}</dd></div><div><dt>Votre quotidien<small>vos budgets, poste par poste</small></dt><dd>−${money(c.quot, '', true)}</dd></div><div class="tot"><dt>Ce qu'il reste</dt><dd class="${libre < 0 ? 'neg' : ''}">${money(libre, '', true)}</dd></div><div><dt>Ce que vous voulez mettre de côté<small>${c.prov ? `dont ${eu(c.prov, true)} de provisions` : 'placements et épargne de précaution'}</small></dt><dd>${money(c.O, '', true)}</dd></div>${c.ecart ? `<div class="tot"><dt>À trouver chaque mois</dt><dd class="neg">${money(c.ecart, '', true)}</dd></div>` : ''}</dl></section>
${c.ecart ? `<section class="card"><h3>Où trouver ${eu(c.ecart, true)}</h3>${c.pistes.length ? `<p class="soft small">En baissant vos budgets poste par poste${B.catsProfil(pfActif()).length ? ', en commençant par ce que vous m\'avez désigné' : ''}${DEFIS ? '. Chaque baisse devient un défi du mois : c\'est lui qui vous aide à la tenir.' : '.'}</p>
${c.pistes.map(p => { const C = B.CATS[p.cat], mo = c.moy?.[p.cat]; return `<div class="ppl"><span class="cic">${C.ic}</span><span><b>${defiLbl(p.cat)}</b><small>budget ${eu(p.base, true)} → ${eu(p.cible, true)}${mo != null ? ` · vous dépensez en moyenne ${eu(mo, true)}` : ''}${D.some(x => x.type === 'cat' && x.cat === p.cat) ? ' · défi en cours' : ''}</small></span><b class="g">+${eu(p.gain, true)}</b></div>`; }).join('')}
<div class="pl total"><span><b>Trouvé dans le quotidien</b></span><span class="iv">${money(c.trouve, '', true)}</span></div>
<div class="row"><button class="btn gr sm" data-act="objdefis">${DEFIS ? 'Baisser ces budgets et lancer les défis' : 'Baisser ces budgets'}</button></div>${DEFIS && c.pistes.filter(p => !D.some(x => x.type === 'cat' && x.cat === p.cat)).length > place ? '<p class="soft small">Trois défis au plus à la fois : les budgets baissent tous, les défis suivants attendront le mois prochain.</p>' : ''}` : (c.quot ? '<p class="soft small">Vos budgets du quotidien sont déjà baissés autant que raisonnable : tenez vos défis, et cherchez le reste ci-dessous.</p>' : '<p class="soft small">Renseignez vos budgets du quotidien dans Mon plan : Pépite pourra chercher poste par poste.</p>')}
${c.manque ? `<p class="warn small">Même ainsi, il manque <b>${eu(c.manque, true)}</b> par mois. Deux leviers : revoir ce qui part tout seul (abonnements, assurances, énergie, téléphone : à comparer et renégocier), ou viser un peu moins pour commencer et monter ensuite.</p><div class="row"><button class="btn ghost sm" data-act="recs" data-v="sortie">Revoir ce qui part tout seul</button><button class="btn ghost sm" data-act="go" data-v="plan">Ajuster mon objectif</button></div>` : ''}</section>` : ''}
<section class="card"><h3>Mois après mois</h3>${mois.length || cur ? [...mois.map(m => [m, false]), ...(cur ? [[cur, true]] : [])].map(([m, enCours]) => { const v = enCours ? misDeCote(m) : misDeCote(m), pc = Math.min(100, Math.round(v / c.O * 100)); return `<div class="objm"><span>${cap(nomMois(m.start))}${enCours ? ' <small>(en cours)</small>' : ''}</span><div class="bar"><i class="${pc >= 100 ? 'ok' : ''}" style="width:${pc}%"></i></div><b>${eu(v, true)}</b></div>`; }).join('') + `<p class="soft small">Mis de côté chaque mois (épargne, placements, provisions), face à votre objectif de ${eu(c.O, true)}.</p>` : '<p class="soft small">Le suivi commence avec votre premier mois.</p>'}</section>
</main>${tabbar()}`;
}

/* ---------- foyer commun : chacun son compte, un foyer partagé sur invitation, l'espace perso reste privé ---------- */
// Ce que chacun a dépensé ce mois-ci dans le foyer commun (dépenses notées seulement).
function quiLigne(c) {
  if (!enCommun()) return '';
  const t = {}; for (const o of OPS) if (o.auteur && o.sens === 'sortie' && B.estNotee(o) && o.date >= c.start && o.date < c.next) t[o.auteur] = (t[o.auteur] || 0) + o.montant;
  const L = F.membres.filter(u => t[u]); return L.length ? `<p class="small qui">👥 ${L.map(u => `${esc(nomDe(u))} : <b>${eu(t[u], true)}</b>`).join(' · ')}</p>` : '';
}
const codeInvit = () => { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(8)); return [...r].map(x => A[x % A.length]).join(''); };
const lienInvit = c => `${location.origin}${location.pathname}?invit=${c}`;
async function lireInvit() {
  try {
    const s = await getDoc(doc(db, 'invitations', invitCode.toUpperCase()));
    const v = s.exists() ? s.data() : null;
    INVIT = v && v.exp > Date.now() ? { ...v, code: invitCode.toUpperCase() } : { invalide: true };
    if (INVIT.foyer && ESPACES.some(e => e.id === INVIT.foyer)) { INVIT = null; ls.set('pb-invit', ''); invitCode = ''; }
  } catch (e) { console.error(e); INVIT = { invalide: true }; }
  if (INVIT) sheet = { t: 'rejoindre', nom: '' };
  render();
}
function rejoindreSheet() {
  const I2 = INVIT || {};
  if (I2.invalide) return simpleSheet('Invitation', '<p>Ce code n\'est plus valable : une invitation dure 48 heures. Demandez-en une nouvelle.</p>', '<div class="row"><button class="btn sm" data-act="invitoff">Fermer</button></div>');
  return simpleSheet(`Rejoindre le foyer de ${esc(I2.nom || 'votre conjoint')}`, `<p>Vous partagerez le plan du foyer et ses dépenses communes. Votre espace perso reste privé : personne d'autre ne le voit.</p><label>Votre prénom<input data-f="sheet.nom" maxlength="20" value="${esc(sheet.nom || '')}" placeholder="Prénom"></label>${sheet.err ? `<p class="err">${sheet.err}</p>` : ''}`,
    '<div class="row"><button class="btn ghost sm" data-act="invitoff">Pas maintenant</button><button class="btn sm" data-act="rejoindre">Rejoindre</button></div>');
}
function foyerSheet() {
  const moi = user.uid, C = enCommun(), proprio = F && F.id === moi;
  if (C) return simpleSheet('Foyer commun', `<p class="soft">Le plan et les dépenses de cet espace sont partagés. Chacun garde son espace perso, que personne d'autre ne voit.</p>
${F.membres.map(u => `<div class="ppl"><span class="ppc">${u === F.id ? '★' : ''}</span><span><b>${esc(nomDe(u))}${u === moi ? ' (vous)' : ''}</b>${u === F.id ? '<small>a créé le foyer</small>' : ''}</span>${proprio && u !== moi ? `<button class="link" data-act="retirer" data-v="${u}">${arm === 'retirer' + u ? 'Confirmer' : 'Retirer'}</button>` : ''}</div>`).join('')}
<label>Votre prénom<input data-f="sheet.nom" maxlength="20" value="${esc(sheet.nom ?? (F.noms || {})[moi] ?? '')}"></label><div class="row"><button class="btn ghost sm" data-act="monnom">Enregistrer mon prénom</button></div>
${sheet.code ? invitBloc(sheet.code) : F.membres.length < 6 ? '<div class="row"><button class="btn ghost sm" data-act="inviter">Inviter une autre personne</button></div>' : ''}
${!proprio ? `<div class="row"><button class="btn ghost sm danger" data-act="quitter">${arm === 'quitter' ? 'Confirmer : quitter le foyer commun' : 'Quitter le foyer commun'}</button></div>` : ''}`);
  return simpleSheet('Foyer commun', `<p>À deux, chacun son compte : partagez un foyer commun (le plan du ménage et ses dépenses), et gardez chacun un espace perso que l'autre ne voit pas.</p>
<label>Votre prénom<input data-f="sheet.nom" maxlength="20" value="${esc(sheet.nom ?? (F?.noms || {})[moi] ?? '')}" placeholder="Prénom"></label>
${sheet.code ? invitBloc(sheet.code) : `<div class="row"><button class="btn sm" data-act="inviter">Créer une invitation</button></div><p class="soft small">Cet espace deviendra le foyer commun, avec ce qu'il contient déjà. Votre conjoint crée son propre compte, puis entre le code.</p>`}
<h4>Vous avez reçu un code ?</h4><label>Code d'invitation<input data-f="sheet.code2" maxlength="8" style="text-transform:uppercase" value="${esc(sheet.code2 || '')}" placeholder="ABCD2345"></label><div class="row"><button class="btn ghost sm" data-act="saisircode">Rejoindre</button></div>${sheet.err ? `<p class="err">${sheet.err}</p>` : ''}`);
}
const invitBloc = c => `<div class="invit"><p class="small">Code à donner à votre conjoint, valable 48 heures :</p><p class="code">${c}</p><div class="row"><button class="btn sm" data-act="partager" data-v="${c}">Envoyer le lien</button></div><p class="soft small">Il ou elle crée son compte avec son propre e-mail, puis ouvre le lien ou entre le code dans Réglages, « Foyer commun ».</p></div>`;

/* ---------- mon profil : ce que la personne dit d'elle, et l'accompagnement qui en découle ---------- */
// Seuls les objectifs comptent désormais ; les anciennes cases « ce qui vous ressemble » sont ignorées.
const pfActif = () => ({ buts: F?.profil?.buts || [] });
const pfVide = () => ({ traits: [], buts: [], rythme: '' });
const pfDe = p => ({ traits: [...(p?.traits || [])], buts: [...(p?.buts || [])], rythme: p?.rythme || '' });
const pfPropre = (P, now) => ({ buts: P.buts.filter(k => B.PROFIL_BUTS[k]).slice(0, 2), maj: now });
const pfCur = () => ob ? ob.pf : sheet?.t === 'profil' ? sheet.pf : null;
const prioBoost = () => B.prioProfil(F ? pfActif() : { buts: ob?.pf?.buts || [] });
const propDefis = () => B.trierDefis(B.proposeDefis(OPS, F.reglages.budgetsCat || {}, moisComplets(3)), pfActif());
const pfLbl = k => (B.PROFIL_TRAITS[k] || B.PROFIL_BUTS[k] || {}).l || k;
function profilForm(P) {
  const pill = (act, k, on, l) => `<button class="pill" data-act="${act}" data-k="${k}" aria-pressed="${on}">${l}</button>`;
  return `<div class="card pf"><h3>Ce que vous aimeriez</h3><p class="soft small">Un ou deux objectifs : ils font passer devant les priorités qui comptent pour vous.</p><div class="pills">${Object.entries(B.PROFIL_BUTS).map(([k, t]) => pill('pfbut', k, P.buts.includes(k), t.l)).join('')}</div></div>
<p class="soft small">Vos réponses restent dans votre compte et servent seulement à adapter votre accompagnement et vos priorités. Vous pouvez les modifier ou les effacer dans Réglages.</p>`;
}
function profilSheet() {
  return simpleSheet('Mes objectifs', `<p class="soft">Ce que vous aimeriez : Pépite s'en sert pour l'ordre de vos priorités et votre accompagnement.</p>${profilForm(sheet.pf)}`,
    `<div class="row">${F.profil ? `<button class="btn ghost sm" data-act="pfclear">${arm === 'pfclear' ? 'Confirmer l\'effacement' : 'Tout effacer'}</button>` : ''}<button class="btn sm" data-act="pfsave">Enregistrer</button></div>`);
}
// Astuces propres au profil, en tête de liste du poste concerné (« * » : tous les postes).
const AST_PROFIL = {
  impulsif: { shopping: [['panier', 'Laisser un panier en ligne 48 heures avant de valider'], ['carte', 'Retirer sa carte bancaire enregistrée des sites marchands']], divers: [['panier', 'Laisser un panier en ligne 48 heures avant de valider']] },
  flou: { '*': [['capture', 'Importer une capture de sa banque chaque dimanche']] },
  habitude: { divers: [['an', 'Calculer ce que cette habitude coûte sur un an'], ['espacer', 'Ajouter un jour sans chaque semaine']] },
  enfants: { shopping: [['occasion', 'Acheter d\'occasion, surtout pour les enfants'], ['liste', 'Faire la liste des vrais besoins avant chaque saison']] },
  vetements: { shopping: [['saison', 'Un seul achat de vêtements par saison, liste à l\'appui'], ['vendre', 'Vendre ce qui ne sert plus avant d\'acheter']] },
  couple: { '*': [['deux', 'Faire le point du défi à deux chaque dimanche']] }
};
function astucesPour(cat) {
  const tr = F?.profil?.traits || [], vu = new Set();
  return [...tr.flatMap(k => AST_PROFIL[k]?.[cat] || AST_PROFIL[k]?.['*'] || []), ...(ASTUCES[cat] || ASTUCES.divers)].filter(([id]) => !vu.has(id) && vu.add(id));
}
// Ce que Pépite propose de faire ce mois-ci, d'après le profil. Trois actions au plus, dans l'ordre où la personne les a données.
function actionsProfil(P) {
  const k = moisDefi(), L = defisDe(k), out = [], vu = new Set(), add = (id, a) => { if (!vu.has(id)) { vu.add(id); out.push(a); } };
  const prop = propDefis(), oc = objCalc();
  if (oc?.ecart) add('obj', { t: `Objectif ${eu(oc.O, true)} : il manque ${eu(oc.ecart, true)}`, s: oc.pistes.length ? `${eu(oc.trouve, true)} sont à trouver dans votre quotidien.` : 'Voyez où trouver la différence.', b: '<button class="btn sm" data-act="go" data-v="objectif">Y arriver</button>' });
  else if (!oc && (P.buts || []).some(b => ['coussin', 'projet', 'investir', 'transmettre'].includes(b))) add('obj', { t: 'Décider ce que vous mettez de côté', s: 'Dans Mon plan, chaque mois : c\'est votre objectif, Pépite vous aide à le tenir.', b: '<button class="btn sm" data-act="go" data-v="plan">Mon plan</button>' });
  for (const t of P.traits || []) {
    const T = B.PROFIL_TRAITS[t]; if (!T) continue;
    for (const c of DEFIS ? T.cats || [] : []) {
      const D = L.find(x => x.type === 'cat' && x.cat === c), x = prop.find(y => y.cat === c);
      if (D) add('d' + c, { t: `Votre défi ${defiLbl(c).toLowerCase()} est lancé`, s: `Objectif ${eu(D.cible, true)} ce mois-ci, contre ${eu(D.base, true)} avant.` });
      else if (!L.length && x && x.cat === (propDefis()[0] || {}).cat) continue; // déjà proposé par la carte défi
      else if (x && L.length < B.MAX_DEFIS) add('d' + c, { t: `Défi ${defiLbl(c).toLowerCase()}`, s: `${eu(x.base, true)} → ${eu(x.cible, true)} par mois : ${eu(x.gain, true)} de gagnés.`, b: `<button class="btn gr sm" data-act="defigo" data-c="${c}">Relever</button>` });
      else if (L.length < B.MAX_DEFIS) add('d' + c, { t: `Défi ${defiLbl(c).toLowerCase()}`, s: 'Indiquez ce que vous y dépensez aujourd\'hui et votre objectif.', b: `<button class="btn gr sm" data-act="mondefi" data-cat="${c}">Créer</button>` });
    }
    if (DEFIS && T.defi) { const D = L.find(x => x.type === 'tag' && (x.nom || '').toLowerCase() === T.defi.toLowerCase());
      if (D) add('t' + t, { t: `Votre défi « ${esc(D.nom)} » est lancé`, s: 'Touchez 🎯 en notant ces dépenses.' });
      else if (L.length < B.MAX_DEFIS) add('t' + t, { t: `Défi « ${T.defi} »`, s: 'Vous fixez votre objectif ; vous marquez ces dépenses avec 🎯.', b: `<button class="btn gr sm" data-act="mondefi" data-nom="${esc(T.defi)}" data-tc="${T.tc}">Créer</button>` }); }
    if (t === 'abonnements') add('abos', { t: 'Faire le tri dans vos abonnements', s: 'Listez-les un par un : on garde ceux qu\'on utilise vraiment.', b: '<button class="btn ghost sm" data-act="abos">Voir</button>' });
    if (t === 'flou') add('capt', { t: 'Tout noter pendant un mois', s: 'Le plus rapide : une capture de votre banque chaque dimanche.', b: impInput('Importer', 'btn ghost sm') });
    if (t === 'couple') add('deux', { t: 'Le point du mois à deux', s: 'Le 1er, dix minutes ensemble devant le point du mois : le plan devient commun.' });
  }
  if ((P.buts || []).includes('projet') && !lignesProv().length) add('proj', { t: 'Une provision pour votre projet', s: 'Un montant chaque mois, mis de côté à part : le projet se finance sans crédit.', b: '<button class="btn ghost sm" data-act="go" data-v="plan">Créer</button>' });
  if ((P.buts || []).includes('investir')) add('inv', { t: 'Investir, dans le bon ordre', s: 'D\'abord le coussin de précaution, puis un montant fixe chaque mois. Pour choisir un placement, un conseiller (CIF) enregistré à l\'Orias.' });
  return out.slice(0, 3);
}
const RDV = { jour: 'Votre rendez-vous : 30 secondes le soir pour noter la journée.', semaine: 'Votre rendez-vous : le dimanche, une capture de votre banque et le tour de vos défis.', detail: 'Votre rendez-vous : le détail poste par poste, plus bas, chaque semaine.' };
function accompCard() {
  const P = pfActif();
  if (B.profilVide(P)) return ls.get('pb-pfoff', '') > today() ? '' : `<section class="card accomp"><div class="say">${MASCOT('clin-doeil', 'hm', 'point')}<p><b>Vos objectifs</b><br>En un geste : ce que vous aimeriez. Vos priorités partiront de là.</p></div><div class="row"><button class="btn sm" data-act="profil">C'est parti</button><button class="btn ghost sm" data-act="pfoff">Plus tard</button></div></section>`;
  const A = actionsProfil(P), tags = (P.buts || []).slice(0, 2);
  return `<section class="card accomp"><h3>Mon accompagnement</h3>${tags.length ? `<p class="soft small">Vous m'avez dit : ${tags.map(k => `<span class="tag">${pfLbl(k)}</span>`).join(' ')}</p>` : ''}
${A.map((a, i) => `<div class="ppl"><span class="ppc">${i + 1}</span><span><b>${a.t}</b><small>${a.s}</small></span>${a.b || ''}</div>`).join('') || '<p class="soft">Rien d\'urgent : continuez à noter, le point du mois vous dira où en sont vos efforts.</p>'}
${P.rythme ? `<p class="soft small">${RDV[P.rythme]}</p>` : ''}<button class="link" data-act="profil">Modifier mon profil</button></section>`;
}

/* ---------- feuilles ---------- */
function padSheet() {
  const p = padS, entree = p.sens === 'entree';
  const sugg = entree ? Object.keys(B.CATS_IN) : B.suggest(OPS);
  const catBtn = (k, c) => `<button class="catb ${p.cat === k ? 'on' : ''}" data-act="padcat" data-k="${k}"><span>${c.ic}</span><b>${c.label}</b></button>`;
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'del'];
  return `<div class="sheet pad"><header><div class="tabs2 mini"><button data-act="padsens" data-v="sortie" aria-pressed="${!entree}">Dépense</button><button data-act="padsens" data-v="entree" aria-pressed="${entree}">Rentrée</button></div><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>
${p.editId ? '' : impInput('📷 Importer une capture de ma banque', 'impbtn')}<div class="amount ${entree ? 'g' : ''}">${p.buf ? esc(p.buf) : '0'}<span> €</span></div>
<div class="padrow"><div class="pills">${[[today(), 'Aujourd\'hui'], [B.addDays(today(), -1), 'Hier']].map(([d, l]) => `<button class="pill" data-act="paddate" data-v="${d}" aria-pressed="${p.date === d}">${l}</button>`).join('')}<label class="pill datep" aria-pressed="${p.date !== today() && p.date !== B.addDays(today(), -1)}">${p.date !== today() && p.date !== B.addDays(today(), -1) ? dShort(p.date) : 'Autre jour'}<input type="date" data-f="pad.date" value="${p.date}" max="${B.addDays(today(), 60)}"></label></div>
<input class="note" placeholder="Note (facultatif)" data-f="pad.note" value="${esc(p.note)}" maxlength="140">${DEFIS && !entree && defisDe(moisDefi()).some(D => D.type === 'tag') ? `<div class="pills provp"><span class="small">Pour un défi ?</span>${defisDe(moisDefi()).filter(D => D.type === 'tag').map(D => `<button class="pill" data-act="paddefi" data-v="${D.id}" aria-pressed="${p.defi === D.id}">🎯 ${esc(D.nom)}</button>`).join('')}</div>` : ''}${!entree && (lignesProv().length || (F.epargne || 0) > 0) ? `<div class="pills provp"><span class="small">Payé avec :</span><button class="pill" data-act="padprov" data-v="" aria-pressed="${!p.prov}">Mon quotidien</button>${lignesProv().map(r => `<button class="pill" data-act="padprov" data-v="${r.id}" aria-pressed="${p.prov === r.id}">🏖️ ${esc(r.libelle)} · ${eu(cagnotte(r.id), true)}</button>`).join('')}${(F.epargne || 0) > 0 ? `<button class="pill" data-act="padprov" data-v="precaution" aria-pressed="${p.prov === 'precaution'}">🛟 Épargne de précaution · ${eu(F.epargne, true)}</button>` : ''}</div>${p.prov === 'precaution' ? '<p class="soft small">Pour un vrai imprévu : la dépense ne pèse pas sur votre quotidien, elle est prise sur votre coussin. Pensez à le reconstituer.</p>' : ''}` : ''}${entree ? '<p class="soft small center">Vos revenus réguliers sont déjà dans votre plan : notez ici l\'exceptionnel (prime, remboursement, vente…).</p>' : ''}</div>
<div class="keys">${keys.map(k => `<button data-act="key" data-k="${k}" aria-label="${k === 'del' ? 'Effacer' : k}">${k === 'del' ? I.del : k}</button>`).join('')}</div>
<p class="soft small center">${p.editId ? 'Choisissez la catégorie ou enregistrez' : 'Touchez une catégorie pour enregistrer'}</p>
<div class="cats">${entree ? Object.entries(B.CATS_IN).map(([k, c]) => catBtn(k, c)).join('') : sugg.map(k => catBtn(k, B.CATS[k])).join('') + (p.all ? Object.entries(B.CATS).filter(([k]) => !sugg.includes(k)).map(([k, c]) => catBtn(k, c)).join('') + catBtn('epargne', B.CAT_EPARGNE) : `<button class="catb more" data-act="padall"><span>⋯</span><b>Autres</b></button>`)}</div>
${p.editId ? `<div class="row"><button class="btn danger sm" data-act="opdel">${arm === 'opdel' ? 'Confirmer la suppression' : 'Supprimer'}</button><button class="btn sm" data-act="padsave">Enregistrer</button></div>` : ''}</div>`;
}

function recsSheet() {
  const f = sheet.f, list = RECS.filter(r => (!f || r.sens === f) && !B.estEpargne(r)), tot = list.reduce((x, r) => x + B.mensuel(r), 0);
  return `<div class="sheet"><header><h3>${f === 'entree' ? 'Ce qui rentre' : 'Ce qui part tout seul'}</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>
${f === 'entree' ? '<p class="soft small">Tout ce qui arrive chaque mois sur votre compte : salaires, loyers perçus, allocations, pension.</p>' : `${RULE}<p class="soft small">Ces montants sont déjà déduits de votre plan : ils ne se notent pas. Ce que vous réglez vous-même (argent de poche) apparaît dans « À cocher ».</p>`}
${list.map(r => `<button class="op" data-act="recedit" data-id="${r.id}"><span class="cic">${(r.sens === 'entree' ? B.CATS_IN[r.categorie] : B.CATS[r.categorie] || B.CATS.divers)?.ic || '•'}</span><span class="opt"><b>${esc(r.libelle)}${r.actif === false ? ' <small class="tag">en pause</small>' : ''}</b><small>${freqTxt(r)}${r.sens === 'sortie' && !isAuto(r) ? ' · à cocher' : ''}</small></span><span class="opm ${r.sens === 'entree' ? 'g' : ''}">${r.sens === 'entree' ? '+' : '−'}${money(r.montant)}</span></button>`).join('') || '<p class="soft">Rien pour l\'instant.</p>'}
<p class="small">Total : <b>${eu(tot, true)}</b> par mois.</p>
<div class="row"><button class="btn sm" data-act="recnew" data-v="${f || 'sortie'}">${f === 'entree' ? 'Ajouter un revenu' : 'Ajouter un prélèvement'}</button>${f === 'sortie' ? '<button class="btn ghost sm" data-act="abos">Détailler mes abonnements</button>' : ''}</div></div>`;
}
const jr = j => j === 1 ? '1er' : j;
const freqTxt = r => { const t = freqTxt0(r); if (!['trimestrielle', 'annuelle'].includes(r.frequence) || r.sens !== 'sortie' || B.estEpargne(r)) return t; const nx = B.occurrences(r, today(), B.addDays(today(), 400))[0]; return `${t}${nx ? ` · prochaine : ${dShort(nx)}` : ''}`; };
const freqTxt0 = r => ({ mensuelle: `Chaque mois, le ${jr(r.jour)}`, hebdomadaire: `Chaque ${JOURS[(r.jour || 0) % 7]}`, trimestrielle: `Chaque trimestre, le ${jr(r.jour)} (à partir de ${MOIS[(r.mois || 1) - 1]})`, annuelle: `Chaque année, le ${jr(r.jour)} ${MOIS[(r.mois || 1) - 1]}` }[r.frequence || 'mensuelle']);

function recEditSheet() {
  const r = sheet.r, ep = B.estEpargne(r), cats = r.sens === 'entree' ? B.CATS_IN : ep ? Object.fromEntries(B.EPARGNE_CATS.map(k => [k, B.CATS[k]])) : Object.fromEntries(Object.entries(B.CATS).filter(([k]) => !B.EPARGNE_CATS.includes(k)));
  const opt = (v, l, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`;
  return `<div class="sheet"><header><h3>${r.id ? 'Modifier' : ep ? 'Épargne ou placement' : 'Nouvelle opération régulière'}</h3><button class="iconbtn" data-act="${sheet.back === 'plan' ? 'close' : sheet.back === 'abos' ? 'abos' : 'recs'}" data-v="${r.sens}" aria-label="Retour">‹</button></header>
<label>Nom<input data-f="rec.libelle" value="${esc(r.libelle || '')}" maxlength="60" placeholder="${r.sens === 'entree' ? 'Salaire' : 'Loyer'}"></label>
${r.lienPepite ? `<p class="soft small">Montant repris de l'appli C'est Pépite : <b>${eu(pocheMois())}</b> par mois. Il suit la paie de vos enfants. Décochez un enfant pour l'exclure du calcul.</p>${kidsChecks('px')}<div class="row"><button class="btn ghost sm" data-act="pxfree">Saisir le montant moi-même</button></div>` : `<label>Montant<span class="amt"><input inputmode="decimal" data-f="rec.m" value="${esc(r.m)}"><b>€</b></span></label>`}
${r.categorie === 'logement' || r.categorie === 'immolocatif' ? `<p class="hint">${LOGRULE}</p>` : ''}<label>${ep ? 'Famille' : 'Catégorie'}<select data-f="rec.categorie">${r.sens === 'entree' ? Object.entries(cats).map(([k, c]) => opt(k, `${c.ic} ${c.label}`, r.categorie)).join('') : [['Épargne et placements', B.EPARGNE_CATS], ['Charges', Object.keys(B.CATS).filter(k => !B.EPARGNE_CATS.includes(k))]].sort((x) => (x[1].includes(r.categorie) ? -1 : 1)).map(([g, ks]) => `<optgroup label="${g}">${ks.map(k => opt(k, `${B.CATS[k].ic} ${B.CATS[k].label}`, r.categorie)).join('')}</optgroup>`).join('')}</select></label>${ep ? `<p class="soft small">${cap(B.FAMILLES[r.categorie].dispo)} · ${B.FAMILLES[r.categorie].risque}. Exemples : ${B.FAMILLES[r.categorie].ex}.</p>` : ''}
<label>Fréquence<select data-f="rec.frequence">${[['mensuelle', 'Chaque mois'], ['hebdomadaire', 'Chaque semaine'], ['trimestrielle', 'Chaque trimestre'], ['annuelle', 'Chaque année']].map(([k, l]) => opt(k, l, r.frequence || 'mensuelle')).join('')}</select></label>
${r.frequence === 'hebdomadaire' ? `<label>Jour<select data-f="rec.jour">${[1, 2, 3, 4, 5, 6, 0].map(d => opt(d, JOURS[d], r.jour)).join('')}</select></label>` : `<label>Le<select data-f="rec.jour">${Array.from({ length: 31 }, (_, i) => opt(i + 1, i + 1, r.jour)).join('')}</select></label>`}
${['trimestrielle', 'annuelle'].includes(r.frequence) ? `<label>${r.frequence === 'annuelle' ? 'Mois' : 'Premier mois'}<select data-f="rec.mois">${MOIS.map((m, i) => opt(i + 1, m, r.mois || new Date().getMonth() + 1)).join('')}</select></label>${r.sens === 'sortie' && !B.EPARGNE_CATS.includes(r.categorie) ? `<p class="soft small">Comptée en entier le mois où elle tombe. Ce mois-là, Pépite vous proposera de lisser le trou avec votre épargne.</p>` : ''}` : ''}
<label class="chk"><input type="checkbox" data-f="rec.auto" ${('auto' in r ? r.auto : isAuto(r)) ? 'checked' : ''}><span>${r.sens === 'entree' ? 'Versé automatiquement sur mon compte' : ep ? 'Versé automatiquement (virement programmé ou prélèvement)' : 'Prélevé automatiquement'} : déjà déduit de votre plan. Décochez si vous le réglez vous-même : il apparaîtra dans « À cocher ».</span></label>
${r.sens === 'entree' ? `<label class="chk"><input type="checkbox" data-f="rec.estPaie" ${r.estPaie ? 'checked' : ''}><span>C'est ma paie principale (sa date sert à savoir quel mois votre épargne finance)</span></label>` : ''}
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
function quotSheet() {
  const vc = sheet.q, vie = vcTotal(vc), mes = vieMesuree(), moy = moyennes();
  return `<div class="sheet"><header><h3>Mon quotidien</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>${RULE}
<p class="soft small">Votre budget par mois pour chaque poste. ${moy ? 'Sous chaque poste, la moyenne réellement dépensée sur vos derniers mois complets.' : 'Une estimation suffit : après votre premier mois complet, l\'appli affichera vos dépenses réelles en face.'}</p>
${vcInputs('quot', vc)}${moy ? `<dl class="calc">${VIECATS.filter(k => moy[k]).map(k => `<div><dt>${B.CATS[k].ic} ${VIELBL[k] || B.CATS[k].label}<small>moyenne réellement notée</small></dt><dd>${money(moy[k], '', true)}</dd></div>`).join('')}</dl>` : ''}
${mes != null ? `<p class="soft small">Mesuré sur vos derniers mois, hors prélèvements : <b>${eu(mes, true)}</b> par mois, pour ${eu(vie || 0, true)} estimés.</p>` : ''}
<div class="row"><button class="btn" data-act="quotsave">Enregistrer</button></div></div>`;
}
// Quotidien noté en moyenne par catégorie sur les derniers mois complets (jusqu'à 6). null avant le premier.
function moyennes() {
  const cs = moisComplets(6);
  if (!cs.length) return null;
  const t = {};
  for (const c of cs) for (const o of OPS) if (o.date >= c.start && o.date < c.next && o.sens === 'sortie' && B.estNotee(o)) t[o.categorie] = (t[o.categorie] || 0) + o.montant;
  for (const k in t) t[k] = Math.round(t[k] / cs.length);
  t._n = cs.length;
  return t;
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
  else if (t === 'recs') h = recsSheet();
  else if (t === 'rec') h = recEditSheet();
  else if (t === 'quot') h = quotSheet();
  else if (t === 'familles') h = famillesSheet();
  else if (t === 'defis') h = defisSheet();
  else if (t === 'astuces') h = astucesSheet();
  else if (t === 'imp') h = impSheet();
  else if (t === 'profil') h = profilSheet();
  else if (t === 'solde') h = soldeSheet();
  else if (t === 'geste') h = gesteSheet();
  else if (t === 'foyer') h = foyerSheet();
  else if (t === 'rejoindre') h = rejoindreSheet();
  else if (t === 'bravo') h = bravoSheet();
  else if (t === 'mondefi') h = monDefiSheet();
  else if (t === 'fiche') h = ficheSheet();
  else if (t === 'abos') h = abosSheet();
  else if (t === 'marche') h = marcheSheet(sheet.ns || [sheet.n]);
  else if (t === 'bienvenue') { const c = calc(); h = `<div class="sheet cele">${MASCOT('contente', 'xl', 'wave', 'wide')}<h3>Bienvenue !</h3>${enRodage() ? `<p>Votre plan est prêt. Votre suivi démarre le <b>1er ${nomMois(debutSuivi())}</b> : d'ici là, prenez le pli de noter vos dépenses, sans que ça compte.</p>` : `<p>Ce mois-ci, il vous reste <b>${eu(c.reste, true)}</b> pour votre quotidien.</p>`}<p class="soft">Notez chaque dépense avec le bouton +. Les prélèvements, eux, sont déjà dans votre plan.</p><button class="btn full" data-act="guidego">Comment ça marche ?</button></div>`; }
  else if (t === 'ep') h = simpleSheet('Mon épargne disponible', `<p>Le total de ce que vous avez de côté et pourriez utiliser en cas d'imprévu (livrets, comptes d'épargne), sans l'épargne de vos enfants. L'appli ne le voit pas : c'est vous qui le tenez à jour.</p><label>Montant<span class="amt"><input inputmode="decimal" data-f="sheet.v" value="${esc(sheet.v ?? inEuro(epargne()))}"><b>€</b></span></label>`, `<div class="row"><button class="btn" data-act="epsave">Enregistrer</button></div>`);
  else if (t === 'paie') h = simpleSheet('Jour de paie', `<label>Jour de paie<select data-f="sheet.j">${Array.from({ length: 31 }, (_, i) => `<option ${i + 1 === Number(sheet.j) ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label><p class="soft small">L'appli suit vos dépenses du 1er au dernier jour du mois. Le jour de paie sert à une chose : savoir quel mois votre épargne finance. Une paie reçue à partir du 20 finance le mois suivant.</p>`, `<div class="row"><button class="btn" data-act="paiesave">Enregistrer</button></div>`);
  else if (t === 'mois') h = simpleSheet('La taille de votre coussin', `<p>On conseille souvent 3 mois de dépenses essentielles, et plutôt 6 si vos revenus sont irréguliers (indépendant, intérim, primes variables).</p><div class="pills">${[3, 4, 5, 6].map(n => `<button class="pill" data-act="moisset" data-v="${n}" aria-pressed="${(F.reglages.moisCoussin || 3) === n}">${n} mois</button>`).join('')}</div><p class="soft small">Soit ${eu(besoin() * (F.reglages.moisCoussin || 3), true)} avec ${F.reglages.moisCoussin || 3} mois.</p>`, `<div class="row"><button class="btn gr" data-act="moisok">Valider</button></div>`);
  else if (t === 'occ') h = simpleSheet('Modifier avant de confirmer', `<p>${esc(sheet.r.libelle)}, prévu ${dDay(sheet.d)}.</p><label>Montant réel<span class="amt"><input inputmode="decimal" data-f="sheet.v" value="${esc(sheet.v)}"><b>€</b></span></label>${B.estEpargne(sheet.r) ? '' : `<p class="soft small">Prévu : ${eu(sheet.r.montant)}. Si vous payez moins, la différence revient à votre quotidien du mois ; si vous payez plus, elle en est retirée. Le montant prévu dans votre plan ne change pas.</p>`}`, `<div class="row"><button class="btn ghost sm" data-act="occskip">Pas ce mois-ci</button><button class="btn gr sm" data-act="occsave">Confirmer</button></div>`);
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
  else if (!F) h = ob ? (commun() ? topbar() : '') + obView() + (commun() ? `<button class="link backc" data-act="espace" data-v="${commun().id}">‹ Revenir au foyer commun</button>` : '') + sheetView() : `${commun() ? topbar() : ''}<main class="view splash">${MASCOT('contente', 'big', 'rest', 'wide')}</main>`;
  else h = ({ home: homeView, plan: planView, diag: diagView, objectif: objView, hist: histView, escalier: escalierView, reglages: reglagesView, pepites: pepitesView }[view] || homeView)() + sheetView();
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
  scrim: (el, e) => { if (e.target === el) { sheet = null; arm = null; } },
  calc: () => { showCalc = !showCalc; ls.set('pb-calcvu', '1'); },
  ppoff: () => { ls.set('pb-pp-off', '1'); },
  discret: () => { discret = !discret; ls.set('pb-discret', discret ? '1' : '0'); },
  theme: () => { theme = theme === 'dark' ? 'light' : 'dark'; ls.set('pb-theme', theme); document.documentElement.dataset.theme = theme; },
  lmode: el => { loginMode = el.dataset.v; form.err = ''; },
  reset: async () => { if (!form.email) { form.err = 'Indiquez votre e-mail, puis touchez de nouveau « Mot de passe oublié ».'; return; } try { await sendPasswordResetEmail(auth, form.email); flash('E-mail envoyé', 'Suivez le lien pour choisir un nouveau mot de passe.'); } catch (e) { form.err = 'Envoi impossible. Vérifiez l\'adresse.'; } },
  logout: async () => { await signOut(auth); view = 'home'; sheet = null; ob = null; ls.set('pb-pin', ''); pinHash = ''; unlocked = true; },
  privacy: () => { sheet = { t: 'privacy' }; },
  install: async () => { if (!installEv) return; const e = installEv; installEv = null; e.prompt(); await e.userChoice.catch(() => {}); },
  installhow: () => { sheet = { t: 'installhow' }; },
  solde: el => { const v = solde(el.dataset.d); sheet = { t: 'solde', d: el.dataset.d, m: v != null ? inEuro(Math.abs(v)) : '', neg: v < 0 }; },
  soldeneg: () => { sheet.neg = !sheet.neg; },
  soldesave: async () => { const v = parseEuro(sheet.m); if (v == null) { sheet.err = 'Indiquez un montant.'; return; } await updateDoc(fRef(), { [`soldes.${sheet.d}`]: sheet.neg ? -v : v }); sheet = null; flash('Solde noté'); },
  ecartadd: async el => { const m = { start: el.dataset.m, next: B.moisSuivant(el.dataset.m) }, v = +el.dataset.v; await addDoc(col('operations'), { sens: 'sortie', montant: v, categorie: 'divers', date: B.addDays(m.next, -1), note: 'Écart avec le compte', provision: null, defi: null, env: null, auteur: user.uid, creeLe: Date.now(), via: 'ecart' }); flash(`${eu(v, true)} ajoutés`, `Dans Divers, au ${B.parse(B.addDays(m.next, -1)).getDate()} ${nomMois(m.start)}.`); },
  depok: () => { ls.set('pb-dep-' + debutSuivi(), '1'); },
  essaisdel: async () => {
    if (arm !== 'essaisdel') { arm = 'essaisdel'; return; } arm = null;
    const E = essais(), b = writeBatch(db); E.forEach(o => b.delete(doc(col('operations'), o.id)));
    await b.commit(); ls.set('pb-dep-' + debutSuivi(), '1'); flash(`${E.length > 1 ? `${E.length} essais effacés` : 'Essai effacé'}`, 'Votre historique démarre au 1er.');
  },
  zero: async el => { await updateDoc(fRef(), { jours0: arrayUnion(el.dataset.d) }); usage('zero'); flash('Journée sans dépense notée', 'Bravo, ça compte dans votre série.'); },
  guidego: () => { sheet = { t: 'guide', i: 0 }; },
  guidenext: () => { sheet.i = Math.min(GUIDE.length - 1, (sheet.i || 0) + 1); },
  guideprev: () => { sheet.i = Math.max(0, (sheet.i || 0) - 1); },
  guideend: () => { ls.set('pb-guide6', '1'); sheet = null; showPepites(); },
  pepzoom: el => { sheet = { t: 'pepzoom', id: el.dataset.id }; },
  installoff: () => { installHide = true; ls.set('pb-install-off', '1'); },
  unroute: () => { route = ''; history.replaceState(null, '', location.pathname); },
  // premier lancement
  obnext: () => { ob.err = ''; if (ob.step === 6) return finishOb(); ob.step++; saveOb(); scrollTo(0, 0); },
  obpadd: el => { ob.pl.push({ l: el.dataset.l || '', m: '', j: ob.jour, cat: el.dataset.c, auto: false }); saveOb(); },
  obpdel: el => { ob.pl.splice(Number(el.dataset.i), 1); saveOb(); },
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
  padprov: el => { padS.prov = el.dataset.v || null; },
  paddefi: el => { padS.defi = padS.defi === el.dataset.v ? null : el.dataset.v; if (padS.defi && !padS.cat) { const D = defisDe(moisDefi()).find(x => x.id === padS.defi); if (D) padS.cat = D.cat; } },
  paddate: el => { padS.date = el.dataset.v; },
  padall: () => { padS.all = true; },
  padcat: el => { if (padS.editId) { padS.cat = el.dataset.k; return savePad(padS.cat); } return savePad(el.dataset.k); },
  padsave: () => savePad(padS.cat || (padS.sens === 'entree' ? 'autre' : 'divers')),
  editop: el => { const o = OPS.find(x => x.id === el.dataset.id); if (o) editOp(o); },
  opdel: async () => { if (arm !== 'opdel') { arm = 'opdel'; return; } const o = OPS.find(x => x.id === padS.editId); await deleteDoc(doc(col('operations'), padS.editId)); if (o?.sens === 'epargne') updateDoc(fRef(), { epargne: increment(-o.montant) }); if (o?.provision) updateDoc(fRef(), { [fondsPath(o.provision)]: increment(o.montant) }); arm = null; sheet = null; flash('Supprimé'); },
  undo: async () => { const u = toast?.undo; if (!u) return; await deleteDoc(doc(col('operations'), u.id)); if (u.ep) updateDoc(fRef(), { epargne: increment(-u.ep) }); if (u.prov) updateDoc(fRef(), { [fondsPath(u.prov)]: increment(u.m) }); toast = null; flash('Annulé'); },
  // échéances
  occok: el => confirmOcc(el.dataset.r, el.dataset.d),
  occedit: el => { const r = RECS.find(x => x.id === el.dataset.r); sheet = { t: 'occ', r, d: el.dataset.d, v: inEuro(r.montant) }; },
  occskip: () => { const { r, d } = sheet; sheet = null; return confirmOcc(r.id, d, 0); },
  occsave: () => { const v = parseEuro(sheet.v); if (v == null) return flash('Montant invalide'); const { r, d } = sheet; sheet = null; return confirmOcc(r.id, d, v); },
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
  recs: el => { sheet = { t: 'recs', f: el?.dataset?.v || sheet?.f || 'sortie' }; arm = null; },
  recedit: el => { const r = RECS.find(x => x.id === el.dataset.id); sheet = { t: 'rec', back: el.dataset.b || 'recs', r: { ...r, m: inEuro(r.montant) } }; },
  recnew: el => { const v = el.dataset.v, ep = v === 'epargne', s = ep ? 'sortie' : v; sheet = { t: 'rec', back: ep ? 'plan' : sheet?.t === 'abos' ? 'abos' : 'recs', r: { sens: s, libelle: el.dataset.l || '', m: el.dataset.m || '', categorie: el.dataset.c || (ep ? 'livret' : s === 'entree' ? 'salaire' : 'logement'), frequence: 'mensuelle', jour: s === 'entree' || ep ? F.reglages.jourPaie : 1, actif: true, ...(ep ? { auto: false } : {}) } }; },
  recsave: async () => {
    const r = sheet.r, m = parseEuro(r.m);
    if (!m) return flash('Indiquez un montant');
    const data = { libelle: (r.libelle || '').trim() || (B.CATS[r.categorie] || B.CATS_IN[r.categorie] || {}).label || 'Opération', sens: r.sens, montant: m, categorie: r.categorie, frequence: r.frequence || 'mensuelle', jour: Number(r.jour) || 1, mois: Number(r.mois) || new Date().getMonth() + 1, actif: !r.pause && r.actif !== false ? true : false, estPaie: !!r.estPaie };
    if ('pause' in r) data.actif = !r.pause;
    data.manuel = !('auto' in r ? r.auto : isAuto(r));
    if (data.estPaie) for (const x of RECS) if (x.estPaie && x.id !== r.id) await updateDoc(doc(col('recurrences'), x.id), { estPaie: false });
    if (r.id) await updateDoc(doc(col('recurrences'), r.id), { ...data, lisse: deleteField() }); else await addDoc(col('recurrences'), { ...data, creeLe: Date.now() });
    if (data.estPaie && data.frequence === 'mensuelle' && data.jour !== F.reglages.jourPaie) await updateDoc(fRef(), { 'reglages.jourPaie': data.jour });
    sheet = sheet.back === 'plan' ? null : { t: sheet.back === 'abos' ? 'abos' : 'recs', f: sheet.r.sens }; flash('Enregistré');
  },
  recdel: async () => { if (arm !== 'recdel') { arm = 'recdel'; return; } await deleteDoc(doc(col('recurrences'), sheet.r.id)); arm = null; sheet = sheet.back === 'plan' ? null : { t: sheet.back === 'abos' ? 'abos' : 'recs', f: sheet.r.sens }; },
  paie: () => { sheet = { t: 'paie', j: F.reglages.jourPaie, c: F.reglages.cycle }; },
  paiesave: async () => { const j = Number(sheet.j); await updateDoc(fRef(), { 'reglages.jourPaie': j }); const p = paieRec(); if (p && p.frequence !== 'hebdomadaire') await updateDoc(doc(col('recurrences'), p.id), { jour: j }); sheet = null; flash('Enregistré'); },
  quot: () => { sheet = { t: 'quot', q: vcFromF() }; },
  mois: () => { sheet = { t: 'mois' }; },
  ptvert: async el => { await updateDoc(fRef(), { [`points.${el.dataset.m}.vert`]: el.dataset.v === '1' }); },
  ptbonus: async el => { const v = Number(el.dataset.v), k = el.dataset.m; await addDoc(col('operations'), { sens: 'epargne', montant: v, categorie: 'epargne', date: today(), note: `Reste ${deMois(k)}`, auteur: user.uid, creeLe: Date.now(), via: 'mois' }); await updateDoc(fRef(), { epargne: increment(v), [`points.${k}.bonus`]: v }); flash(`${eu(v, true)} de plus sur votre épargne`); },
  ptfin: async el => { const k = el.dataset.m, up = { [`points.${k}.fait`]: today() };
    const autoPrec = lignesEp().filter(r => isAuto(r) && (B.FAMILLES[r.categorie] || {}).precaution).reduce((x, r) => x + B.mensuel(r), 0);
    if (autoPrec && !(points()[k] || {}).autoEp) { up.epargne = increment(autoPrec); up[`points.${k}.autoEp`] = autoPrec; }
    if (!(points()[k] || {}).autoProv) { const ap = lignesProv().filter(isAuto); for (const r of ap) up[`provisions.${r.id}`] = increment(B.mensuel(r)); if (ap.length) up[`points.${k}.autoProv`] = true; }
    for (const D of defisDe(k)) if (!D.statut) { const dep = B.depDefi(OPS, D, moisRef(k)); up[`${dPath(k, D.id)}.statut`] = dep <= D.cible ? 'reussi' : 'rate'; up[`${dPath(k, D.id)}.dep`] = dep; up[`${dPath(k, D.id)}.gain`] = Math.max(0, D.base - dep); }
    if (el.dataset.aj) { up[`points.${k}.ajuste`] = true; const bc = { ...(F.reglages.budgetsCat || {}) }; for (const a of B.ajustements(OPS.filter(B.estNotee), bc, moisComplets(3), VIECATS)) bc[a.k] = a.prop; up['reglages.budgetsCat'] = bc; up['reglages.vieCourante'] = VIECATS.reduce((x, c) => x + (bc[c] || 0), 0) || null; }
    await updateDoc(fRef(), up); flash(el.dataset.aj ? 'Budgets ajustés' : 'Point du mois fait', 'À dans un mois.'); },
  quotsave: async () => { const vc = sheet.q; await updateDoc(fRef(), { 'reglages.vieCourante': vcTotal(vc) ?? null, 'reglages.budgetsCat': vcToCents(vc) }); F.reglages.budgetsCat = vcToCents(vc); sheet = null; flash('Enregistré', 'Votre plan et votre diagnostic sont à jour.'); },
  sante: () => { view = 'diag'; sheet = null; ls.set('pb-santevu', '1'); scrollTo(0, 0); },
  diag: () => { view = 'diag'; ls.set('pb-santevu', '1'); scrollTo(0, 0); },
  defis: () => { sheet = { t: 'defis' }; },
  astuces: el => { sheet = { t: 'astuces', d: el.dataset.d }; },
  fqui: el => { filt.qui = el.dataset.v; },
  espace: el => { if (el.dataset.v !== fid()) changerEspace(el.dataset.v); },
  foyer: () => { sheet = { t: 'foyer', nom: null }; },
  inviter: async () => {
    const nom = (sheet.nom ?? (F.noms || {})[user.uid] ?? '').trim().slice(0, 20); if (!nom) { sheet.err = 'Indiquez votre prénom : votre conjoint saura que l\'invitation vient de vous.'; return; }
    const c = codeInvit(); sheet.err = '';
    await setDoc(doc(db, 'invitations', c), { foyer: fid(), par: user.uid, nom, exp: Date.now() + 48 * 3600000 });
    await updateDoc(fRef(), { [`noms.${user.uid}`]: nom }); sheet.code = c;
  },
  partager: async el => { const c = el.dataset.v, txt = `Rejoignez notre foyer sur C'est Pépite Épargne. Créez votre compte, puis utilisez ce code : ${c} (valable 48 heures).`; try { if (navigator.share) await navigator.share({ title: 'C\'est Pépite Épargne', text: txt, url: lienInvit(c) }); else { await navigator.clipboard.writeText(`${txt} ${lienInvit(c)}`); flash('Lien copié'); } } catch (e) { /* partage annulé */ } },
  saisircode: () => { const c = (sheet.code2 || '').trim().toUpperCase(); if (c.length < 6) { sheet.err = 'Le code fait 8 caractères.'; return; } invitCode = c; ls.set('pb-invit', c); sheet = null; lireInvit(); },
  rejoindre: async () => {
    const nom = (sheet.nom || '').trim().slice(0, 20); if (!nom) { sheet.err = 'Indiquez votre prénom.'; return; }
    const v = INVIT; if (!v?.foyer) return;
    try {
      await updateDoc(doc(db, 'foyers', v.foyer), { membres: arrayUnion(user.uid), invit: v.code, [`noms.${user.uid}`]: nom });
      deleteDoc(doc(db, 'invitations', v.code)).catch(() => {});
      INVIT = null; invitCode = ''; ls.set('pb-invit', ''); sheet = null; changerEspace(v.foyer); flash('Bienvenue dans le foyer commun', 'Votre espace perso reste privé.');
    } catch (e) { console.error(e); sheet.err = 'Impossible de rejoindre : le code a peut-être expiré.'; }
  },
  invitoff: () => { INVIT = null; invitCode = ''; ls.set('pb-invit', ''); sheet = null; },
  monnom: async () => { const nom = (sheet.nom || '').trim().slice(0, 20); if (!nom) return; await updateDoc(fRef(), { [`noms.${user.uid}`]: nom }); flash('Prénom enregistré'); },
  retirer: async el => { const u = el.dataset.v; if (arm !== 'retirer' + u) { arm = 'retirer' + u; return; } arm = null; await updateDoc(fRef(), { membres: arrayRemove(u), [`noms.${u}`]: deleteField() }); flash('Retiré du foyer commun'); },
  quitter: async () => { if (arm !== 'quitter') { arm = 'quitter'; return; } arm = null; await updateDoc(fRef(), { membres: arrayRemove(user.uid), [`noms.${user.uid}`]: deleteField() }); sheet = null; changerEspace(persoId()); flash('Vous avez quitté le foyer commun', 'Votre espace perso est intact.'); },
  focusall: () => { focusAll = !focusAll; },
  quotall: () => { quotAll = !quotAll; },
  dplie: el => { const d = el.dataset.d; dOuv.has(d) ? dOuv.delete(d) : dOuv.add(d); },
  lisse: async el => {
    const k = el.dataset.k, c = el.dataset.c, x = moisCharge(moisDe(k)); if (!x) return;
    const a = c === 'serrer' ? 0 : x.a, par = c === 'serrer' ? 0 : x.par;
    await updateDoc(fRef(), { [`lissages.${k}`]: { choix: c, montant: a, par, rattrapage: c === 'serrer' ? [] : x.suite, d: today() }, ...(c === 'precaution' && a ? { epargne: increment(-a) } : {}) });
    flash(c === 'serrer' ? 'C\'est noté' : 'Trou lissé', c === 'serrer' ? `Votre quotidien ${deMois(k)} en tient compte.` : `${eu(a, true)} ${c === 'precaution' ? 'pris sur votre coussin' : 'mis de côté en moins'} en ${nomMois(k)}, rattrapés ensuite.`);
  },
  geste: () => { sheet = { t: 'geste', di: '', a: null, m: '', txt: '', choisi: false }; },
  gestea: el => { const D = defisDe(moisDefi()).find(x => x.id === el.dataset.d), a = el.dataset.a, tx = a ? (astucesPour(D?.cat).find(([id]) => id === a) || [])[1] : ''; Object.assign(sheet, { di: el.dataset.d, a, choisi: true, m: sheet.m || prefill(D, tx) }); },
  gestesave: async () => {
    const k = moisDefi(), m = parseEuro(sheet.m) || 0, D = defisDe(k).find(x => x.id === sheet.di), id = 'g' + Date.now();
    const tx = sheet.a ? (astucesPour(D?.cat).find(([x]) => x === sheet.a) || [])[1] : (sheet.txt || '').trim().slice(0, 80);
    await updateDoc(fRef(), { [`gestes.${k}.${id}`]: { d: today(), defi: sheet.di || null, a: sheet.a || null, t: tx || null, m } });
    const G = [...gestesDe(k), { m }]; sheet = { t: 'bravo', m, n: G.length, tot: sommeG(G) };
  },
  objdefis: async () => {
    const c = objCalc(), k = moisDefi(), D = defisDe(k); if (!c?.pistes.length) return;
    const L = DEFIS ? c.pistes.filter(p => !D.some(x => x.type === 'cat' && x.cat === p.cat)).slice(0, B.MAX_DEFIS - D.length) : [];
    await updateDoc(fRef(), { ...Object.fromEntries(c.pistes.map(p => [`reglages.budgetsCat.${p.cat}`, p.cible])), ...Object.fromEntries(c.pistes.filter(p => !(F.reglages.base0 || {})[p.cat]).map(p => [`reglages.base0.${p.cat}`, p.base])), ...Object.fromEntries(c.pistes.map(p => [p, D.find(x => x.type === 'cat' && x.cat === p.cat)]).filter(([p, x]) => x && p.cible < x.cible).map(([p, x]) => [`${dPath(k, x.id)}.cible`, p.cible])), ...Object.fromEntries(L.map(p => [dPath(k, 'c_' + p.cat), { id: 'c_' + p.cat, type: 'cat', cat: p.cat, base: p.base, cible: p.cible, astuces: {}, debut: today(), objectif: true }])) });
    flash(`${eu(c.trouve, true)} trouvés par mois`, `${c.pistes.length > 1 ? 'Budgets baissés' : 'Budget baissé'}${L.length ? `, ${L.length > 1 ? `${L.length} défis lancés` : 'défi lancé'}` : ''}.`);
  },

  profil: () => { sheet = { t: 'profil', pf: pfDe(F.profil) }; },
  pfoff: () => { ls.set('pb-pfoff', B.addDays(today(), 14)); },
  pftrait: el => { const P = pfCur(), k = el.dataset.k; if (!P) return; const i = P.traits.indexOf(k); if (i >= 0) P.traits.splice(i, 1); else P.traits.push(k); },
  pfbut: el => { const P = pfCur(), k = el.dataset.k; if (!P) return; const i = P.buts.indexOf(k); if (i >= 0) P.buts.splice(i, 1); else { P.buts.push(k); if (P.buts.length > 2) P.buts.shift(); } },
  pfryt: el => { const P = pfCur(); if (P) P.rythme = P.rythme === el.dataset.k ? '' : el.dataset.k; },
  pfsave: async () => { const P = sheet.pf; await updateDoc(fRef(), { profil: B.profilVide(P) ? deleteField() : pfPropre(P, Date.now()) }); sheet = null; flash('Profil enregistré', 'Vos défis et vos priorités en tiennent compte.'); },
  pfclear: async () => { if (arm !== 'pfclear') { arm = 'pfclear'; return; } arm = null; await updateDoc(fRef(), { profil: deleteField() }); sheet = null; flash('Profil effacé'); },
  impok: el => { const o = sheet?.L?.[+el.dataset.i]; if (o) o.ok = !o.ok; },
  impgo: () => impEnregistre(),
  astplie: el => { const d = el.dataset.d; astOuvert.has(d) ? astOuvert.delete(d) : astOuvert.add(d); },
  defigo: async el => {
    const k = moisDefi(), c = el.dataset.c, x = propDefis().find(y => y.cat === c); if (!x) return;
    if (defisDe(k).length >= B.MAX_DEFIS) return flash('Trois défis au plus', 'Arrêtez-en un pour en lancer un autre.');
    const id = 'c_' + c;
    await updateDoc(fRef(), { [dPath(k, id)]: { id, type: 'cat', cat: c, base: x.base, cible: x.cible, astuces: {}, debut: today() } });
    sheet = { t: 'astuces', d: id }; flash(`Défi lancé : ${defiLbl(c).toLowerCase()}`, `Objectif : ${eu(x.cible, true)} en ${nomMois(k)}.`);
  },
  defisuite: async el => {
    const k0 = el.dataset.m, D = defisDe(k0).find(x => x.id === el.dataset.d); if (!D) return;
    const k = B.moisSuivant(k0), { k: _, statut, dep, gain, verse, ...rest } = D;
    await updateDoc(fRef(), { [dPath(k, D.id)]: { ...rest, base: Number(el.dataset.b), cible: Number(el.dataset.cb), astuces: Object.fromEntries(Object.entries(D.astuces || {}).filter(([, v]) => v === 'ok')), debut: today() } });
    flash(`Défi ${deMois(k)} : ${eu(Number(el.dataset.cb), true)}`, 'Vos astuces qui marchent sont gardées.');
  },
  mondefi: el => { if (el?.dataset?.cat) { sheet = { t: 'mondefi', c: null, tc: 'shopping' }; return ACT.mdcat({ dataset: { v: el.dataset.cat } }); } sheet = el?.dataset?.nom ? { t: 'mondefi', c: 'autre', nom: el.dataset.nom, tc: el.dataset.tc || 'divers' } : { t: 'mondefi', c: null, tc: 'shopping' }; },
  mdcat: el => { const c = el.dataset.v; sheet.c = c; sheet.err = ''; if (c !== 'autre') { const x = propDefis().find(y => y.cat === c); const b0 = x ? x.base : (F.reglages.budgetsCat || {})[c] || 0; sheet.base = b0 ? inEuro(b0) : ''; sheet.cible = b0 ? inEuro(B.cibleDefi(c, b0)) : ''; } else { sheet.base = ''; sheet.cible = ''; } },
  mondefigo: async () => {
    const S = sheet, k = moisDefi(), base = parseEuro(S.base), cible = parseEuro(S.cible), tag = S.c === 'autre';
    if (tag && !(S.nom || '').trim()) { S.err = 'Donnez un nom à votre défi.'; return; }
    if (!base || cible == null || cible >= base) { S.err = 'L\'objectif doit être plus bas que ce que vous dépensez aujourd\'hui.'; return; }
    if (defisDe(k).length >= B.MAX_DEFIS) { S.err = 'Trois défis au plus à la fois.'; return; }
    const id = tag ? 't' + Date.now().toString(36) : 'c_' + S.c;
    await updateDoc(fRef(), { [dPath(k, id)]: { id, type: tag ? 'tag' : 'cat', cat: tag ? S.tc || 'divers' : S.c, ...(tag ? { nom: S.nom.trim().slice(0, 40) } : {}), base, cible, astuces: {}, debut: today() } });
    sheet = { t: 'astuces', d: id }; flash(`Défi lancé : ${tag ? S.nom.trim() : defiLbl(S.c).toLowerCase()}`, `Objectif : ${eu(cible, true)} par mois.`);
  },
  defistop: async el => { const id = el.dataset.d; if (arm !== 'defistop' + id) { arm = 'defistop' + id; return; } arm = null; await updateDoc(fRef(), { [dPath(moisDefi(), id)]: deleteField() }); flash('Défi arrêté'); },
  astset: async el => { const k = moisDefi(), D = defisDe(k).find(x => x.id === el.dataset.d), id = el.dataset.id; if (!D) return; await updateDoc(fRef(), { [`${dPath(k, D.id)}.astuces.${id}`]: (D.astuces || {})[id] ? deleteField() : 'test' }); },
  astok: async el => { const k = moisDefi(), D = defisDe(k).find(x => x.id === el.dataset.d), id = el.dataset.id; if (!D) return; await updateDoc(fRef(), { [`${dPath(k, D.id)}.astuces.${id}`]: (D.astuces || {})[id] === 'ok' ? 'test' : 'ok' }); },
  defiverse: async el => { const v = Number(el.dataset.v), k = el.dataset.m, D = defisDe(k).find(x => x.id === el.dataset.d); if (!D) return; await addDoc(col('operations'), { sens: 'epargne', montant: v, categorie: 'epargne', date: today(), note: `Défi ${defiNom(D).toLowerCase()} ${deMois(k)}`, auteur: user.uid, creeLe: Date.now(), via: 'mois' }); await updateDoc(fRef(), { epargne: increment(v), [`${dPath(k, D.id)}.verse`]: v }); flash(`${eu(v, true)} de plus sur votre épargne`, 'Le fruit de votre défi.'); },
  defioff: el => { ls.set('pb-defioff-' + el.dataset.k, '1'); },
  familles: () => { sheet = { t: 'familles' }; ls.set('pb-famvu', '1'); },
  oblg: el => { ob.lg = ob.lg === el.dataset.v ? null : el.dataset.v; },
  logset: async el => { await updateDoc(fRef(), { 'reglages.logement': el.dataset.v }); },
  stats: () => { updateDoc(fRef(), { statsOff: !F.statsOff }); },
  avis: () => { sheet = { t: 'avis', v: '' }; },
  avissend: async () => { const t = (sheet.v || '').trim(); if (!t) return; try { await addDoc(collection(db, 'avis'), { uid: user.uid, text: t.slice(0, 2000), app: 'budget', v: VERSION, date: Date.now() }); sheet = null; flash('Merci !', 'Votre avis a bien été envoyé.'); } catch (e) { flash('Envoi impossible'); } },
  csv: () => exportCSV(),
  wipe: async () => { if (enCommun()) return flash('Foyer commun', F.id === user.uid ? 'Retirez d\'abord les autres membres (Réglages, « Foyer commun »).' : 'Quittez d\'abord le foyer commun.'); if (arm !== 'wipe') { arm = 'wipe'; return; } arm = null; try { await wipe(); flash('Données budget supprimées'); } catch (e) { console.error(e); flash('Suppression impossible'); } },
  pin: () => { sheet = { t: 'pin', v: '' }; },
  pinsave: async () => { if (pinHash) { pinHash = ''; ls.set('pb-pin', ''); sheet = null; return flash('Code retiré'); } if (!/^\d{4}$/.test(sheet.v || '')) return flash('4 chiffres, s\'il vous plaît'); pinHash = await sha(sheet.v); ls.set('pb-pin', pinHash); sheet = null; flash('Code activé'); },
  pinkey: async el => { const k = el.dataset.k; pinErr = false; pinBuf = k === 'del' ? pinBuf.slice(0, -1) : (pinBuf + k).slice(0, 4); if (pinBuf.length === 4) { if (await sha(pinBuf) === pinHash) { unlocked = true; afterData(); } else { pinErr = true; } pinBuf = ''; } }
};

document.addEventListener('click', async e => {
  const m = e.target.closest('.mask');
  if (m && discret && !reveal) { reveal = true; clearTimeout(revealT); revealT = setTimeout(() => { reveal = false; render(); }, 8000); render(); return; }
  const el = e.target.closest('[data-act]'); if (!el) return;
  // Un clic dans une feuille remonte jusqu'au fond : ne rien faire (sinon le rendu écrase une case à cocher avant son « change »).
  if (el.dataset.act === 'scrim' && e.target !== el) return;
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
  if (root === 'env' && sheet?.e) { setPath(sheet.e, rest.join('.'), v); if (commit && rest[0] === 'vc') { sheet.e.vir = inEuro(envProp()) || '0'; render(); } return; }
  if (root === 'imp' && sheet?.L) { const o = sheet.L[+rest[0]]; if (o) o[rest[1]] = v; return; }
  if (root === 'sheet') { sheet[rest[0]] = v; if (live) render(); return; }
  if (root === 'q') { filt.q = v; render(); return; }
  form[f] = v;
}
document.addEventListener('input', e => { if (e.target.type !== 'checkbox' && e.target.tagName !== 'SELECT') update(e.target, false); });
document.addEventListener('change', e => { if (e.target.matches?.('input[data-imp]')) { const f = [...e.target.files]; e.target.value = ''; importer(f); return; } update(e.target, true); });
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
