// C'est Pépite Épargne (ex-Budget, V1 du 28/11/2026). Appli web installable, même projet Firebase que l'appli enfants.
import { Idiomorph } from './vendor/idiomorph.esm.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, collection, onSnapshot, setDoc as setDoc0, updateDoc as updateDoc0, addDoc as addDoc0, deleteDoc as deleteDoc0, getDocs, getDoc, writeBatch as writeBatch0, collectionGroup, increment as increment0, arrayUnion as arrayUnion0, arrayRemove as arrayRemove0, deleteField as deleteField0, query, where } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { firebaseConfig, CONTACT, ADMIN } from './config.js';
import { privacyHTML, PRIVACY_VERSION } from './legal.js';
import { MASC, BODY, MINI, MINI_D } from './mascot.js';
import { LOGO, LOGO_WM } from './logo.js';
import * as B from './budget.js';
import * as J from './journal.js';
import { MATS, matSVG, mystSVG } from './pepites.js';

const VERSION = 'v2.64.3';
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
const fmtD = k => { if (!k) return '–'; const d = B.parse(k); return `${d.getDate() === 1 ? '1er' : d.getDate()} ${MOISC[d.getMonth()]}`; };
const dShort = k => { const d = B.parse(k); return `${d.getDate()} ${MOISC[d.getMonth()]}`; };
const dDay = k => `le ${B.parse(k).getDate()}`;
const parseEuro = s => { const t = String(s || '').replace(/[\s  €]/g, '').replace('.', ','); if (!/^\d+(,\d{0,2})?$/.test(t)) return null; return B.toCents(t); };
const inEuro = c => c ? String(c / 100).replace('.', ',') : '';
const typo = h => h.replace(/ ([:;!?»])/g, `${N}$1`).replace(/« /g, `«${N}`);
const ls = { get: (k, d) => { try { return localStorage.getItem(k) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

/* ---------- mascotte (même code que l'appli enfants) ---------- */
const MVB = { full: '22 24 172 140', tight: '31 45 152 118', wide: '8 16 186 148' };
if (!document.getElementById('pcpm')) document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><clipPath id="pcp"><path d="${BODY}"/></clipPath><clipPath id="pcpm"><path d="${MINI_D}"/></clipPath></defs></svg>`);
const POSES = { rest: [52.5, 146, 0, 1], wave: [38, 92, 30, 1.05], point: [42, 126, -30, 1], chalk: [40, 124, -40, 1], coin: [42, 150, 0, 1], flag: [38, 100, 10, 1], heart: [50, 146, 0, 1], bite: [116, 144, -25, 1], mouth: [106, 140, 0, 1.1], chin: [94, 146, -12, 1] };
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
  return `<svg class="masc m-${expr} ${cls}" viewBox="${MVB[v]}" aria-hidden="true">${MASC[expr] || MASC.contente}${ARM(p)}</svg>`;
};

/* ---------- état ---------- */
let auth, db, user = null, authReady = false;
let F = null, fLoaded = false, OPS = [], RECS = [], subs = [], subsF = [], opsOk = false, recsOk = false;
let CAG = null; // l'appli enfants sert-elle déjà sur ce compte ? null tant qu'on ne sait pas
let KB = [];
let KIDS = null; // enfants de l'appli C'est Pépite sur le même compte (lecture seule)
let KEV = {}, kevSubs = {}; const pocheFait = new Set(); // gestes des enfants (lecture seule) et dépenses déjà créées
let view = 'home', sheet = null, toast = null, toastT = null, histTab = 'ops', an = { m: '', k: '', g: 'jour', j: '', tout: false }, filt = { env: 'tout', q: '', qui: '' };
let loginMode = 'in', form = { email: '', pw: '', ok: false, err: '', busy: false };
let ob = null, padS = null, arm = null, calcInit = false, quiDemande = false, focusAll = false, quotAll = false;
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
let adminData = null, adminErr = '';
let pushState = null, pushBusy = false, NP = null, npSig = '', npT = null;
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
  jOublie();
  subF = onSnapshot(fRef(), s => {
    snap.F = s;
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

/* ---------- historique des actions : tout ce qu'une action écrit peut être défait (journal.js) ---------- */
// Les écritures passent par ces fonctions, qui notent au passage ce qui change dans le foyer. Celles qui finissent par 0
// n'enregistrent rien : badges, marches, synchronisations, mesure d'usage.
const snap = { F: null, operations: [], recurrences: [] }, SENS = new WeakMap(), marque = (v, s) => { SENS.set(v, s); return v; };
const increment = n => marque(increment0(n), { i: n }), arrayUnion = (...v) => marque(arrayUnion0(...v), { u: v }), arrayRemove = (...v) => marque(arrayRemove0(...v), { r: v }), deleteField = () => marque(deleteField0(), { x: 1 });
const sentinelle = v => (v && typeof v === 'object' ? SENS.get(v) : null);
const jEtat = d => { if (d === 'F') return snap.F?.exists() ? snap.F.data() : null; const [c, id] = d.split('/'), s = snap[c].find(x => x.id === id); return s ? s.data() : null; };
// Chemin dans le foyer ouvert, ou null si l'écriture ne le concerne pas (notifications, avis, invitations…).
const jChemin = r => { const p = r.path.split('/'); return p[0] !== 'foyers' || p[1] !== fid() ? null : p.length === 2 ? 'F' : p.length === 4 && (p[2] === 'operations' || p[2] === 'recurrences') ? `${p[2]}/${p[3]}` : null; };
let jAct = null, jT = null, jLoc = {}, jCache = {};
function jOuvre() { jFlush(); jAct = { id: 'j' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now(), p: user?.uid || '', l: '', c: [] }; }
function jOublie() { clearTimeout(jT); jT = null; jAct = null; jLoc = {}; jCache = {}; }
function jDecrit(k, ref, data) {
  const d = F && user ? jChemin(ref) : null; if (!d) return null;
  if (k === 'upd') return J.changement(d, data, jEtat(d) || {}, sentinelle);
  const v = k === 'add' ? data : jEtat(d); return v && d !== 'F' ? { d, k, v } : null;
}
function jNote(L) { L = L.filter(Boolean); if (!L.length) return () => {}; if (!jAct) jOuvre(); const e = jAct; e.c.push(...L); e.sale = true; clearTimeout(jT); jT = setTimeout(jFlush, 400); return () => { e.c = e.c.filter(c => !L.includes(c)); e.sale = true; }; }
const ecrit = (L, f) => { const raye = jNote(L); return f().catch(e => { raye(); throw e; }); };
const updateDoc = (r, d) => ecrit([jDecrit('upd', r, d)], () => updateDoc0(r, d));
const setDoc = (r, d, o) => ecrit([o?.merge ? null : jDecrit('add', r, d)], () => o ? setDoc0(r, d, o) : setDoc0(r, d));
const addDoc = async (c, d) => { const r = doc(c); await setDoc(r, d); return r; };
const deleteDoc = r => ecrit([jDecrit('del', r)], () => deleteDoc0(r));
function writeBatch() {
  const b = writeBatch0(db), L = [];
  return { set: (r, d, o) => { if (!o?.merge) L.push(jDecrit('add', r, d)); o ? b.set(r, d, o) : b.set(r, d); }, update: (r, d) => { L.push(jDecrit('upd', r, d)); b.update(r, d); }, delete: r => { L.push(jDecrit('del', r)); b.delete(r); }, commit: () => ecrit(L, () => b.commit()) };
}
// Range l'action en cours dans le foyer : une ligne de texte par action, partagée entre les membres.
function jFlush() {
  clearTimeout(jT); jT = null;
  const e = jAct; if (!e || !e.sale || !F) return; e.sale = false;
  if (!J.compte(e.c)) { if (jLoc[e.id]) { delete jLoc[e.id]; updateDoc0(fRef(), { [`journal.${e.id}`]: deleteField0() }).catch(console.error); } return; }
  const { sale, ...x } = e, txt = JSON.stringify(x);
  jLoc[e.id] = x;
  if (txt.length > J.MAX_TAILLE) return; // trop gros pour être gardé : annulable seulement tant que l'appli reste ouverte
  const up = { [`journal.${e.id}`]: txt };
  for (const id of J.aOublier(journal())) if (id !== e.id) { up[`journal.${id}`] = deleteField0(); delete jLoc[id]; }
  updateDoc0(fRef(), up).catch(console.error);
}
// Les actions connues, de la plus récente à la plus ancienne.
function journal() {
  const R = {};
  for (const [id, s] of Object.entries(F?.journal || {})) { if (jCache[id]?.s !== s) { try { jCache[id] = { s, e: JSON.parse(s) }; } catch (e) { continue; } } R[id] = jCache[id].e; }
  // Ce qui est déjà arrivé dans le foyer prime : l'autre membre peut l'avoir annulé depuis.
  for (const [id, e] of Object.entries(jLoc)) { if (F?.journal?.[id] === JSON.stringify(e)) delete jLoc[id]; else R[id] = e; }
  return Object.values(R).sort((a, b) => b.t - a.t);
}
async function jAnnule(L) {
  L = L.filter(Boolean); if (!L.length) return false;
  const b = writeBatch(db), ref = d => { if (d === 'F') return fRef(); const [c, id] = d.split('/'); return doc(col(c), id); };
  const val = x => x.i !== undefined ? increment(x.i) : x.u ? arrayUnion(...x.u) : x.r ? arrayRemove(...x.r) : x.x ? deleteField() : x.v;
  for (const w of J.inverse(L, jEtat)) w.k === 'del' ? b.delete(ref(w.d)) : w.k === 'set' ? b.set(ref(w.d), w.v) : b.update(ref(w.d), Object.fromEntries(Object.entries(w.f).map(([p, x]) => [p, val(x)])));
  const tout = journal(); if (!jAct) jOuvre();
  const moi = jAct; moi.u = L.map(e => e.id); moi.l = 'Annulation';
  // On marque ce qui vient d'être annulé ; défaire une annulation remet ses actions en service.
  const up = {}, note = e => { jLoc[e.id] = e; up[`journal.${e.id}`] = JSON.stringify(e); };
  for (const e of L) { if (e.u) for (const y of tout.filter(y => e.u.includes(y.id))) { const { x, ...r } = y; note(r); } note({ ...e, x: moi.id }); }
  b.update(fRef(), up); const fini = b.commit(); jFlush(); await fini; return true;
}
const jNomRec = id => esc((RECS.find(r => r.id === id) || journal().flatMap(e => e.c).find(c => c.d === `recurrences/${id}` && c.v)?.v || {}).libelle || 'une ligne supprimée');
const jFonds = k => !k ? 'votre quotidien' : k === 'tickets' ? 'vos titres-restaurant' : k === 'precaution' ? 'votre épargne' : `« ${jNomRec(k)} »`;
const jPoste = k => esc(posteLbl(k));
// Ce qu'une action a changé, en phrases.
function jLignes(e) {
  const mt = c => discret && !reveal ? money(c) : eu(c);
  const R = [], fl = (x, f) => `${x.b === undefined || x.b === null ? 'rien' : f(x.b)} → ${x.a === undefined || x.a === null ? 'rien' : f(x.a)}`, E = v => typeof v === 'number' ? mt(v) : esc(v), D = v => dShort(v);
  const nomOp = o => `${catLbl(o).ic} ${esc(o.note && o.recurrenceId ? o.note : catLbl(o).label)}${o.note && !o.recurrenceId ? `, ${esc(o.note)}` : ''}`;
  for (const c of e.c) {
    const [g, id] = c.d.split('/');
    if (g === 'operations') {
      if (c.k !== 'upd') { R.push(`${c.k === 'add' ? 'Ajouté' : 'Supprimé'} : ${nomOp(c.v)}, ${mt(c.v.montant)}, le ${dShort(c.v.date)}`); continue; }
      const o = OPS.find(x => x.id === id) || journal().flatMap(x => x.c).find(x => x.d === c.d && x.v)?.v, n = o ? nomOp(o) : 'Opération supprimée depuis', f = c.f, k0 = R.length;
      if (f.montant) R.push(`${n} : ${f.montant.i !== undefined ? mt(f.montant.i) : fl(f.montant, E)}`);
      if (f.categorie) R.push(`${n} : catégorie ${fl(f.categorie, v => esc((B.CATS[v] || B.CATS_IN[v] || { label: v }).label))}`);
      if (f.date) R.push(`${n} : date ${fl(f.date, D)}`);
      if (f.note) R.push(`${n} : note modifiée`);
      if (f.provision) R.push(`${n} : payée avec ${jFonds(f.provision.b)} → ${jFonds(f.provision.a)}`);
      if (f.avance || f.rendu || f.perdu) R.push(`${n} : suivi de l'avance`);
      if (R.length === k0) R.push(`${n} : ${f.precVir ? 'virement noté' : f.quot ? 'gardée sur votre quotidien' : 'détails modifiés'}`);
    } else if (g === 'recurrences') {
      if (c.k !== 'upd') { R.push(`${c.k === 'add' ? 'Ajouté au plan' : 'Retiré du plan'} : ${recIc(c.v)} ${esc(c.v.libelle || '')}, ${mt(c.v.montant)}`); continue; }
      const n = `Plan, ${jNomRec(id)}`, f = c.f, k0 = R.length;
      if (f.montant) R.push(`${n} : ${fl(f.montant, E)}`);
      if (f.libelle) R.push(`${n} : nom ${fl(f.libelle, v => `« ${esc(v)} »`)}`);
      if (f.jour) R.push(`${n} : jour ${fl(f.jour, v => esc(v))}`);
      if (f.actif) R.push(`${n} : ${f.actif.a === false ? 'mis en pause' : 'réactivé'}`);
      if (R.length === k0) R.push(`${n} : ${f.charges || f.deja ? 'liste des charges' : f.vir ? 'virement noté' : 'réglages modifiés'}`);
    } else for (const [p, x] of Object.entries(c.f)) {
      const s = p.split('.'), m = x.i !== undefined ? `${x.i > 0 ? '+' : '−'}${mt(Math.abs(x.i))}` : fl(x, E);
      if (p === 'epargne') R.push(`🛟 Votre épargne : ${m}`);
      else if (s[0] === 'provisions' && s[1]) R.push(`🎯 Cagnotte « ${jNomRec(s[1])} » : ${m}`);
      else if (p === 'reglages.budgetsCat') { const a = x.a || {}, b = x.b || {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if ((a[k] || 0) !== (b[k] || 0)) R.push(`Budget ${jPoste(k)} : ${mt(b[k] || 0)} → ${mt(a[k] || 0)}`); }
      else if (p.startsWith('reglages.budgetsCat.')) R.push(`Budget ${jPoste(s[2])} : ${m}`);
      else if (s[0] === 'reports') R.push(`Report de ${nomMois(s[1])} : ${m}`);
      else if (p === 'reglages.moisCoussin') R.push(`Taille du coussin : ${fl(x, v => `${v} mois`)}`);
      else if (p === 'reglages.tickets') R.push(`Titres-restaurant : ${m} par mois`);
      else if (s[0] === 'points') R.push(`Point du mois de ${nomMois(s[1])}`);
      else if (s[0] === 'lissages') R.push('Choix pour rattraper le mois');
      else if (s[0] === 'soldes') R.push('Solde de votre compte');
    }
  }
  const U = [...new Set(R)]; return U.length ? U : ['Réglage modifié'];
}
const jTitre = e => e.l && !/^(Supprimé|Retiré|Enregistré|Modifié|Noté)e?s?$/.test(e.l) ? esc(e.l) : jLignes(e)[0];
const jHeure = e => new Date(e.t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const jJour = e => { const k = B.key(new Date(e.t)); return k === today() ? 'Aujourd\'hui' : k === B.addDays(today(), -1) ? 'Hier' : cap(dLong(k)); };
function jSheet() {
  const T = journal();
  if (sheet.id) {
    const e = T.find(x => x.id === sheet.id); if (!e) { sheet.id = null; return jSheet(); }
    const u = e.x && T.find(x => x.id === e.x), lies = J.aDefaire(T, u ? u.id : e.id).filter(x => x.id !== (u || e).id), dep = u ? [] : J.depuis(T, e.id), ls_ = jLignes(e), n = lies.length + 1;
    const autres = u ? T.filter(x => u.u.includes(x.id) && x.id !== e.id) : [], liste = L => `<ul class="small jl">${L.map(x => `<li>${jTitre(x)} <span class="soft">(${jJour(x).toLowerCase()}, ${jHeure(x)})</span></li>`).join('')}</ul>`;
    return simpleSheet(jTitre(e), `<p class="soft small">${jJour(e)} à ${jHeure(e)}${enCommun() ? `, par ${esc(nomDe(e.p))}` : ''}${u ? ` · annulée ${jJour(u).toLowerCase()} à ${jHeure(u)}` : ''}</p>
<p class="small"><b>Ce que cette action a changé</b></p><ul class="small jl">${ls_.slice(0, 12).map(l => `<li>${l}</li>`).join('')}${ls_.length > 12 ? `<li>et ${ls_.length - 12} autres changements</li>` : ''}</ul>
${autres.length ? `<p class="small"><b>Annulée en même temps, donc rétablie aussi</b></p>${liste(autres)}` : ''}${lies.length ? `<p class="small"><b>${lies.length > 1 ? 'Ces actions plus récentes en dépendent' : 'Cette action plus récente en dépend'}</b> : ${lies.length > 1 ? 'elles seront annulées' : 'elle sera annulée'} aussi.</p>${liste(lies)}` : ''}
<div class="row"><button class="btn full" data-act="jun" data-id="${e.id}">${arm === 'jun' ? 'Touchez encore pour confirmer' : u ? (autres.length ? `Rétablir ces ${autres.length + 1} actions` : 'Rétablir cette action') : n > 1 ? `Annuler ces ${n} actions` : 'Annuler cette action'}</button></div>
${dep.length > n ? `<div class="row"><button class="btn ghost full" data-act="jdep" data-id="${e.id}">${arm === 'jdep' ? `Touchez encore : ${dep.length} actions annulées` : 'Tout annuler depuis cette action'}</button></div><p class="soft small">Les ${dep.length} actions faites depuis, celle-ci comprise. Votre budget revient à ce qu'il était juste avant.</p>` : ''}`, '<div class="row"><button class="link" data-act="jliste">‹ Toutes les actions</button></div>');
  }
  const L = T.filter(e => !e.u), G = {}; L.forEach(e => (G[jJour(e)] = G[jJour(e)] || []).push(e));
  return simpleSheet('Mes dernières actions', `<p class="soft small">Un doigt qui glisse, un mauvais choix ? Touchez une action pour voir ce qu'elle a changé et l'annuler. Pépite garde les ${J.MAX} dernières.</p>
${L.length ? Object.entries(G).map(([j, es]) => `<section class="day"><header><b>${j}</b></header>${es.map(e => { const l = jLignes(e), t = jTitre(e); return `<button class="op${e.x ? ' jx' : ''}" data-act="jvoir" data-id="${e.id}"><span class="opt"><b>${t}</b><small>${jHeure(e)}${enCommun() ? ` · ${esc(nomDe(e.p))}` : ''}${e.x ? ' · annulée' : l[0] !== t ? ` · ${l[0]}${l.length > 1 ? ` et ${l.length - 1} autre${l.length > 2 ? 's' : ''}` : ''}` : ''}</small></span>${I.chev}</button>`; }).join('')}</section>`).join('') : '<p class="soft nothing">Rien pour l\'instant : vos prochaines actions s\'afficheront ici.</p>'}`);
}

/* ---------- Firebase ---------- */
try {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  onAuthStateChanged(auth, u => {
    user = u; authReady = true;
    subs.forEach(f => f()); subsF.forEach(f => f()); subs = []; subsF = []; if (subF) { subF(); subF = null; } ESPACES = []; espace = null;
    F = null; fLoaded = false; OPS = []; RECS = []; KB = []; KIDS = null; CAG = null; opsOk = false; recsOk = false;
    Object.values(kevSubs).forEach(f => f()); kevSubs = {}; KEV = {}; pocheFait.clear();
    if (u) {
      subs.push(onSnapshot(doc(db, 'familles', u.uid), s => {
        CAG = s.exists() && (s.data().kids || []).length > 0;
        KIDS = s.exists() ? (s.data().kids || []).map(k => ({ id: k.id, name: k.name || 'Enfant', weekly: Number(k.weekly) || 0, test: !!k.test, petit: !!k.petit })).filter(k => k.weekly > 0) : [];
        // Prénom, jour et mois de naissance seulement, pour préparer les cadeaux (jamais l'année).
        KB = s.exists() ? (s.data().kids || []).filter(k => !k.test && k.name && /^\d{4}-\d{2}-\d{2}$/.test(k.birth || '')).map(k => ({ id: k.id, l: k.name, mo: Number(k.birth.slice(5, 7)), j: Number(k.birth.slice(8, 10)) })) : [];
        ecouterEnfants(); syncPoche(); render();
      }, () => { KIDS = []; CAG = true; }));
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
  subsF.push(onSnapshot(col('operations'), s => { snap.operations = s.docs; opsOk = true; OPS = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : (b.creeLe || 0) - (a.creeLe || 0)); afterData(); }));
  subsF.push(onSnapshot(col('recurrences'), s => { snap.recurrences = s.docs; recsOk = true; RECS = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => (b.estPaie ? 1 : 0) - (a.estPaie ? 1 : 0) || (a.sens < b.sens ? -1 : 1) || b.montant - a.montant); syncPoche(); afterData(); }));
  usage('ouvertures', { v: VERSION, inst: standalone(), m: (F.membres || []).length || 1 });
  if (params.get('n')) usage('notifClic');
  if (pushState === null) checkPush();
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
// Une opération régulière est automatique (prélèvement, virement) sauf si on a choisi de la valider à la main.
// Par défaut, l'argent de poche se valide à la main : on le donne souvent soi-même.
const estPoche = r => r.categorie === 'enfants' && /poche/i.test(r.libelle || '');
const isAuto = r => r.manuel != null ? !r.manuel : !estPoche(r);
// Quotidien réellement dépensé (hors prélèvements) : moyenne des mois complets, null avant le premier.
function vieMesuree() {
  if (!F) return null;
  const cs = moisComplets(3);
  if (!cs.length) return null;
  const tot = cs.reduce((t, c) => t + OPS.filter(o => o.date >= c.start && o.date < c.next && B.estNotee(o)).reduce((x, o) => x + B.valDep(o), 0), 0);
  return Math.round(tot / cs.length);
}
/* Le plan : revenus − ce qui part tout seul − épargne = quotidien. */
const prelMois = () => RECS.filter(r => r.sens === 'sortie' && r.actif !== false && !B.estEpargne(r)).reduce((x, r) => x + B.mensuel(r), 0);
// Prélèvements comptés dans le quotidien d'un mois : équivalent mensuel. Les anciennes charges trimestrielles ou annuelles
// (d'avant la provision pour charges) restent comptées le mois où elles tombent, le temps d'être rangées dans la provision.
const enBloc = r => ['trimestrielle', 'annuelle'].includes(r.frequence);
// Les lignes telles qu'elles comptent un mois donné : pas encore commencées (r.debut), ou avec l'ancien montant si le
// changement ne vaut qu'à partir d'un mois plus tard (r.avant = { montant, des }).
const RM = (r, m) => r.debut && r.debut > m.start ? null : r.avant && r.avant.des > m.start ? { ...r, montant: r.avant.montant } : r;
const recsDe = (m, L = RECS) => L.map(r => RM(r, m)).filter(Boolean);
const prelDuMois = m => recsDe(m).filter(r => r.sens === 'sortie' && r.actif !== false && !B.estEpargne(r)).reduce((x, r) => x + (enBloc(r) ? B.occurrences(r, m.start, m.next).length * r.montant : B.mensuel(r)), 0);
const blocRecs = () => RECS.filter(r => r.sens === 'sortie' && r.actif !== false && !B.estEpargne(r) && enBloc(r));
/* ---------- provision pour charges ----------
   Une charge trimestrielle ou annuelle n'est pas un prélèvement du mois : elle vit dans une ligne d'épargne « provision »
   (r.charges), alimentée chaque mois de sa part mensuelle, qui la paie quand elle tombe. Le quotidien n'en voit rien. */
// Même en pause, la ligne reste la provision pour charges (ses charges tombent quand même) : on ne la recrée pas.
const provChL = () => { const L = RECS.filter(r => B.estEpargne(r) && r.categorie === 'provision').sort((a, b) => (b.actif !== false) - (a.actif !== false)); return L.find(r => r.pourCharges) || L.find(r => /charge/i.test(r.libelle || '')) || null; };
const provCh = () => provChL();
const chRec = c => ({ frequence: c.f === 'annuelle' ? 'annuelle' : 'trimestrielle', mois: Number(c.mo) || 1, jour: Number(c.j) || 1, montant: c.m });
const recCh = r => ({ id: r.id, l: r.libelle, m: r.montant, f: r.frequence === 'annuelle' ? 'annuelle' : 'trimestrielle', mo: r.mois || 1, j: r.jour || 1, cat: r.categorie || 'divers' });
const chMens = L => (L || []).reduce((x, c) => x + Math.round((c.m || 0) / (c.f === 'annuelle' ? 12 : 3)), 0);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// Échéance d'une charge la plus proche d'une date (pour rattacher un paiement déjà noté).
const occProche = (r, d) => B.occurrences(r, B.addDays(d, -50), B.addDays(d, 50)).sort((x, y) => Math.abs(B.diffDays(x, d)) - Math.abs(B.diffDays(y, d)))[0] || d;
// Les charges de la provision qui tombent entre deux dates, payées (validées) ou non.
function chEntre(a, b, P = provCh()) {
  if (!P) return [];
  return (P.charges || []).flatMap(c => B.occurrences(chRec(c), a, b).map(d => {
    const o = OPS.filter(x => x.chg === c.id && x.occ === d);
    const deja = (P.deja || []).includes(`${c.id}|${d}`);
    return { c, d, o, deja, montant: o.length ? o.reduce((x, y) => x + y.montant, 0) : c.m, paye: o.length > 0 || deja, quand: o.length ? o[0].date : d };
  })).sort((x, y) => x.d.localeCompare(y.d));
}
// Charges payées à un autre montant que prévu (« modifier » dans À cocher) : la différence revient au quotidien du mois.
const ecartsPrel = m => OPS.reduce((x, o) => { if (!o.recurrenceId || o.sens !== 'sortie' || o.date < m.start || o.date >= m.next) return x; const r0 = RECS.find(y => y.id === o.recurrenceId), r = r0 && RM(r0, m); return r && !B.estEpargne(r) ? x + r.montant - o.montant : x; }, 0);
// Ce qui change ce mois-ci par rapport à un mois habituel : charges trimestrielles ou annuelles qui tombent (ou pas), montants réels différents.
function chargesDuMois(m) {
  const bloc = RECS.filter(r => r.sens === 'sortie' && r.actif !== false && !B.estEpargne(r) && enBloc(r));
  const tombe = bloc.filter(r => B.occurrences(r, m.start, m.next).length);
  return { delta: prelDuMois(m) - prelMois(), tombe, bloc, ecart: ecartsPrel(m) };
}
// Charges trimestrielles ou annuelles d'un mois, en montants réels : ce qui tombe (payé ou prévu), ce que le plan en compte chaque mois,
// et les mois suivants qui en sont libres. Tout le vocabulaire des cartes en découle : pas de « moyenne » abstraite.
const jo = d => { const j = B.parse(d).getDate(); return j === 1 ? '1er' : j; };
const et = L => L.length > 1 ? `${L.slice(0, -1).join(', ')} et ${L.at(-1)}` : L[0] || '';
function blocMois(m) {
  const bloc = RECS.filter(r => r.sens === 'sortie' && r.actif !== false && !B.estEpargne(r) && enBloc(r));
  const paye = r => { const o = OPS.find(x => x.recurrenceId === r.id && x.date >= m.start && x.date < m.next); return o ? o.montant : null; };
  const tombe = bloc.filter(r => B.occurrences(r, m.start, m.next).length).map(r => ({ r, d: B.occurrences(r, m.start, m.next)[0], prevu: r.montant, paye: paye(r) }));
  const total = tombe.reduce((x, t) => x + (t.paye ?? t.prevu), 0), moy = bloc.reduce((x, r) => x + B.mensuel(r), 0);
  const tombeDans = k => bloc.some(r => B.occurrences(r, k, B.moisSuivant(k)).length);
  const libres = []; for (let k = B.moisSuivant(m.start), i = 0; i < 11 && !tombeDans(k); i++, k = B.moisSuivant(k)) libres.push(k);
  return { bloc, tombe, total, moy, libres, mens: prelMois() - moy };
}
const quandLibres = L => !L.length ? '' : L.length <= 3 ? `en ${listeMois(L)}` : 'les mois suivants';
const nomsTombe = T => et(T.map(t => `« ${esc(t.r.libelle)} »`));
// Bandeau de l'accueil : ce qui tombe ce mois-ci, ce que ça change, et ce qui se passe ensuite selon le choix fait.
// Ce qu'il reste pour le quotidien sur un mois entier (revenus − prélèvements du mois − épargne du mois).
const quotMois = k => { const m = moisDe(k); return calcDe(m, B.addDays(m.next, -1)).budget; };
// Prochain mois où tombe une charge trimestrielle ou annuelle, et lesquelles.
function prochainBloc(m) {
  for (let k = B.moisSuivant(m.start), i = 0; i < 12; i++, k = B.moisSuivant(k)) { const T = blocMois(moisDe(k)).tombe; if (T.length) return { k, T }; }
  return null;
}
// Bandeau de l'accueil, en montants réels : ce qui tombe, ce qu'il reste pour le quotidien ce mois-ci et les mois suivants.
function chargesNote(m) {
  const X = blocMois(m), L = [], Ls = lissages()[m.start], ratt = Object.entries(lissages()).find(([, x]) => x.choix !== 'serrer' && (x.rattrapage || []).includes(m.start));
  if (!X.bloc.length) return L;
  const k1 = X.libres[0], apres = quandLibres(X.libres), q = quotMois(m.start), q1 = k1 ? quotMois(k1) : null;
  if (X.tombe.length && Ls) {
    const tx = `📅 Mois chargé : ${et(X.tombe.map(t => `« ${esc(t.r.libelle)} » (${eu(t.paye ?? t.prevu, true)})`))} ${X.tombe.length > 1 ? 'tombent' : 'tombe'} ce mois-ci.`;
    const ensuite = k1 ? ` ${cap(apres)}, sans ces charges, il vous restera ${eu(q1, true)} par mois pour le quotidien.` : '';
    if (Ls.choix === 'serrer' || !Ls.montant) L.push(`${tx} Il vous reste ${eu(q, true)} pour le quotidien.${ensuite}`);
    else L.push(`${tx} ${Ls.choix === 'precaution' ? `${eu(Ls.montant, true)} pris sur votre épargne de précaution` : `${eu(Ls.montant, true)} de moins mis de côté`} : il vous reste ${eu(q, true)} pour le quotidien. En ${listeMois(Ls.rattrapage)}, ${eu(Ls.par, true)} de plus à mettre de côté chaque mois${Ls.choix === 'precaution' ? ' pour la reconstituer' : ''}.`);
  } else if (!X.tombe.length) {
    const P = prochainBloc(m);
    L.push(`📅 Pas de charge trimestrielle ce mois-ci${P ? ` : prochaine${P.T.length > 1 ? 's' : ''} en ${nomMois(P.k)} (${et(P.T.map(t => `« ${esc(t.r.libelle)} »`))})` : ''}.${ratt ? ` ${eu(ratt[1].par, true)} de plus à mettre de côté pour rattraper ${nomMois(ratt[0])}.` : ''}`);
  }
  return L;
}
// Détail de « Ce qui part tout seul » : les prélèvements de chaque mois, puis chaque charge trimestrielle ou annuelle qui tombe, au montant réel.
function chargesDetail(m) {
  const X = blocMois(m), ids = new Set(X.tombe.map(t => t.r.id));
  const autres = OPS.filter(o => o.recurrenceId && o.sens === 'sortie' && o.date >= m.start && o.date < m.next && !ids.has(o.recurrenceId)).map(o => [o, RECS.find(r => r.id === o.recurrenceId)]).filter(([o, r]) => r && !B.estEpargne(r) && r.montant !== o.montant);
  if (!X.bloc.length && !autres.length) return '';
  const L = [`${eu(X.mens, true)} de prélèvements chaque mois`];
  for (const t of X.tombe) L.push(`+ ${eu(t.paye ?? t.prevu, true)} « ${esc(t.r.libelle)} » le ${jo(t.d)}${t.paye != null && t.paye !== t.prevu ? `, au lieu de ${eu(t.prevu, true)} prévus` : ''}`);
  if (X.bloc.length && !X.tombe.length) L.push('pas de charge trimestrielle ou annuelle ce mois-ci');
  for (const [o, r] of autres) L.push(`${o.montant > r.montant ? '+' : '−'} ${eu(Math.abs(o.montant - r.montant), true)} : « ${esc(r.libelle)} » payé ${eu(o.montant, true)} au lieu de ${eu(r.montant, true)}`);
  return L.map(x => `<small>${x}</small>`).join('');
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
// Rappels de la provision pour charges : ranger les anciennes charges trimestrielles, dire ce qu'elle paie, programmer le virement.
// Une fois le virement déclaré en place (au bon montant), plus rien.
// Une même charge à deux endroits : un prélèvement mensuel de « Ce qui part tout seul » qui ressemble à la provision pour
// charges (même montant à 2 € près, ou un nom de provision) la ferait compter deux fois.
function chDoublons() {
  const P = provCh(); if (!P || P.actif === false) return [];
  const non = (ls.get('pb-dbl-non', '') || '').split(',');
  return RECS.filter(r => !non.includes(r.id) && r.sens === 'sortie' && r.actif !== false && !B.estEpargne(r) && !enBloc(r) && (Math.abs(B.mensuel(r) - P.montant) <= 200 || /provision/i.test(r.libelle || '')));
}
function chDblCard() {
  const db = chDoublons();
  if (db.length) return `<section class="card pcc"><h3>⚠️ Vos charges trimestrielles sont comptées deux fois</h3><p class="small">${et(db.map(r => `« ${esc(r.libelle)} » (${eu(B.mensuel(r), true)} par mois)`))} dans ce qui part tout seul ressemble à votre provision pour charges (${eu(provCh().montant, true)} par mois). Les deux pèsent sur votre plan et sur votre objectif. Les charges qui ne tombent pas tous les mois ne doivent être que dans la provision.</p><div class="row">${db.map(r => `<button class="btn sm" data-act="chdbl" data-id="${r.id}">Retirer « ${esc(r.libelle)} »</button>`).join('')}<button class="btn ghost sm" data-act="chdblno">Ce n'est pas la même chose</button></div></section>`;
  return '';
}
function chRappel() {
  const bl = blocRecs(), pl = bl.length > 1;
  if (bl.length) return `<section class="card pcc"><h3>🧾 Rangez vos charges trimestrielles</h3><p class="small">${et(bl.map(r => `« ${esc(r.libelle)} »`))} ne ${pl ? 'tombent' : 'tombe'} pas tous les mois. Pépite ${pl ? 'les' : 'la'} sort de ce qui part tout seul et ${pl ? 'les' : 'la'} range dans une provision pour charges : ${eu(chMens(bl.map(recCh)), true)} mis de côté chaque mois, qui ${pl ? 'les' : 'la'} paie le moment venu. Votre quotidien ne bouge plus d'un mois à l'autre.</p><div class="row"><button class="btn sm" data-act="chmig">Ranger dans ma provision</button></div></section>`;
  const P = provCh();
  if (!P && F.reglages.pc) return `<section class="card pcc"><h3>🧾 Votre provision pour charges change de place</h3><p class="small">Elle devient une ligne de Mon plan, avec la liste des charges qu'elle paie : Pépite calcule le versement mensuel et vous prévient quand elles tombent.</p><div class="row"><button class="btn sm" data-act="chgo">Indiquer mes charges</button></div></section>`;
  if (!P) return '';
  if (!(P.charges || []).length) return `<section class="card pcc"><h3>🧾 Que paie votre provision pour charges ?</h3><p class="small">Indiquez les charges qu'elle paie (taxe foncière, copropriété, assurance annuelle…) : Pépite calcule ce qu'il faut y mettre chaque mois et vous prévient quand elles tombent.</p><div class="row"><button class="btn sm" data-act="recedit" data-id="${P.id}" data-b="plan">Indiquer mes charges</button></div></section>`;
  if (!P.montant || (isAuto(P) && (P.virM == null || P.virM === P.montant))) return '';
  const aj = isAuto(P);
  return `<section class="card pcc"><h3>🧾 ${aj ? 'Ajustez votre virement pour charges' : 'Programmez votre virement pour charges'}</h3><p class="small">${aj ? `Vos charges ont changé : passez votre virement automatique à <b>${eu(P.montant, true)}</b> par mois.` : `Dans votre banque, un virement automatique de <b>${eu(P.montant, true)}</b> par mois vers un livret réservé à ces charges, juste après votre paie${!epActif(P, B.debutMois(today())) ? `, à partir ${deMois(epDes(P))} : ce mois-ci, vos charges sont déjà payées` : ''}. Il passe avant toute autre épargne.`} Une fois fait, Pépite ne vous le redemande plus.</p><div class="row"><button class="btn sm" data-act="chvir">C'est fait</button></div></section>`;
}
// Les charges de la provision qui tombent ce mois-ci ou dans les 10 jours : on les valide quand elles passent, même en avance.
function chCard() {
  const P = provCh(); if (!P) return '';
  const t = today(), L = chEntre(B.debutMois(t), B.addDays(t, 11), P); if (!L.some(x => !x.paye)) return '';
  const dispo = Math.max(0, cagnotte(P.id)), du = L.filter(x => !x.paye).reduce((s, x) => s + x.montant, 0);
  const rows = L.map(x => { const C = B.CATS[x.c.cat] || B.CATS.divers, autre = B.debutMois(x.d) !== B.debutMois(t) ? ` ${nomMois(B.debutMois(x.d))}` : '';
    return `<div class="ppl"><span class="cic">${C.ic}</span><span><b>${esc(x.c.l)}</b><small>${x.deja ? `déjà notée dans vos dépenses · ${eu(x.c.m, true)}` : x.paye ? `payée le ${jo(x.quand)} · ${eu(x.montant, true)}` : `${x.d < t ? 'prévue le' : 'le'} ${jo(x.d)}${autre} · ${eu(x.montant, true)}`}</small></span>${x.deja ? `<button class="btn ghost sm" data-act="chdeja" data-c="${x.c.id}" data-d="${x.d}">Annuler</button>` : x.paye ? `<button class="btn ghost sm" data-act="editop" data-id="${x.o[0].id}">Modifier</button>` : `<span class="row"><button class="btn sm" data-act="chpaye" data-c="${x.c.id}" data-d="${x.d}">Payée</button><button class="btn ghost sm" data-act="chdeja" data-c="${x.c.id}" data-d="${x.d}">Déjà notée</button></span>`}</div>`; }).join('');
  const d0 = epDebut(P), avant = d0 && B.debutMois(t) < d0;
  if (avant) return `<section class="card"><h3>🧾 Charges de ${nomMois(B.debutMois(t))}</h3><p class="soft small">Votre provision pour charges ne démarre qu'en ${nomMois(d0)} : celles-ci se paient autrement, sur votre quotidien ou votre épargne de précaution. Déjà notées dans vos dépenses, même sous un autre nom ? Touchez « Déjà notée ». Sinon, « Payée » quand elle passe.</p>${rows}</section>`;
  return `<section class="card"><h3>🧾 Charges à payer avec votre provision</h3><p class="soft small">Validez chacune quand elle passe sur votre compte, même avant sa date. Montant différent ? Corrigez-le ensuite avec « Modifier ». Déjà notée dans vos dépenses, même sous un autre nom ? Touchez « Déjà notée » : elle ne sera pas comptée deux fois.</p>${rows}<p class="small">Dans votre provision : <b>${eu(dispo, true)}</b>.${du > dispo ? ` Il manque ${eu(du - dispo, true)} : vous choisirez d'où il vient au moment de payer.` : ''}</p></section>`;
}
// Paiement d'une charge : la provision paie ce qu'elle peut, le manque vient du quotidien ou de la précaution.
async function chPayer(P, c, d, manque, src) {
  const date = d <= today() ? d : today(), base = { sens: 'sortie', categorie: c.cat || 'divers', date, note: c.l, chg: c.id, occ: d, auteur: user.uid, creeLe: Date.now(), via: 'echeance' }, a = c.m - manque;
  if (a > 0) { await addDoc(col('operations'), { ...base, montant: a, provision: P.id }); await updateDoc(fRef(), { [`provisions.${P.id}`]: increment(-a) }); }
  if (manque > 0) { const pr = src === 'precaution' ? 'precaution' : null; await addDoc(col('operations'), { ...base, montant: manque, provision: pr, ...(pr ? { provT: Date.now() } : { quot: true }) }); if (pr) await updateDoc(fRef(), { epargne: increment(-manque) }); }
  sheet = null;
  flash(`${c.l} · ${eu(c.m)}`, manque > 0 ? `${a > 0 ? `${eu(a)} payés par votre provision, ` : ''}${eu(manque)} ${src === 'precaution' ? 'pris sur votre épargne de précaution : virez-les de votre livret vers votre compte' : 'sur votre quotidien'}.` : 'Payée par votre provision : votre quotidien n\'en porte rien.');
}
// Paiements d'une charge déjà notés avant qu'elle soit dans la provision (même nom, prélèvement supprimé) : rattachés à elle.
// Idem pour les paiements d'une provision pour charges supprimée puis recréée : on les retrouve par le nom de la charge.
async function rattacher(ch, rid) {
  const lim = B.addDays(today(), -120), nom = x => (x || '').trim().toLowerCase();
  const ids = new Set([...ch.map(c => c.id), ...RECS.flatMap(r => (r.charges || []).map(c => c.id))]);
  for (const o of OPS) {
    if (o.sens !== 'sortie' || o.date < lim) continue;
    const orphPrel = o.recurrenceId && !o.chg && !RECS.some(r => r.id === o.recurrenceId), orphChg = o.chg && !ids.has(o.chg);
    if (!orphPrel && !orphChg) continue;
    const c = ch.find(x => nom(x.l) === nom(o.note)); if (!c) continue;
    const up = { chg: c.id, occ: occProche(chRec(c), o.occ || o.date) };
    if (orphPrel) up.recurrenceId = deleteField();
    if (rid && o.provision && o.provision !== 'precaution' && o.provision !== 'tickets' && !RECS.some(r => r.id === o.provision)) up.provision = rid;
    await updateDoc(doc(col('operations'), o.id), up);
  }
}
// Dépense d'un poste sans budget, que l'on garde sur le quotidien : en faire un poste du quotidien, ou la laisser rare.
function horsSheet() {
  const o = OPS.find(x => x.id === sheet.id); if (!o) return '';
  const C = B.CATS[o.categorie] || B.CATS.divers, lb = posteLbl(o.categorie);
  return simpleSheet(`${C.ic} ${lb}`, `<p class="small">Ce poste n'a pas de budget dans votre quotidien : chaque dépense y tombe « hors budget ». C'est pour cela que Pépite vous proposait de la payer avec votre épargne de précaution.</p>
<p class="small"><b>Vous en avez régulièrement ?</b> Donnez-lui un budget mensuel : il comptera dans votre quotidien chaque mois, et ses dépenses ne seront plus signalées.</p>
<label>Budget par mois<span class="amt"><input inputmode="decimal" data-f="sheet.v" value="${esc(sheet.v || '')}"><b>€</b></span></label>
<button class="btn full" data-act="hqbud">Ajouter à mon quotidien</button>
<p class="small"><b>C'est rare ?</b> Gardez cette dépense sur le quotidien de ce mois, sans créer de budget. Si une autre arrive, Pépite vous reposera la question.</p>
<button class="btn ghost full" data-act="hqrare">C'est rare, pas de budget</button>`);
}
function chManSheet() {
  const P = provCh(), c = ((P && P.charges) || []).find(x => x.id === sheet.c); if (!c) return '';
  const dispo = Math.max(0, cagnotte(P.id)), mq = sheet.manque, k = B.debutMois(today()), q = quotMois(k), prec = epargne();
  const opt = (s2, t, sub) => `<button class="opt-c" data-act="chpaye" data-c="${c.id}" data-d="${sheet.d}" data-s="${s2}"><b>${t}</b><small>${sub}</small></button>`;
  return simpleSheet(`${esc(c.l)} · ${eu(c.m, true)}`, `<p class="small">${dispo ? `Votre provision n'a que <b>${eu(dispo, true)}</b>` : 'Votre provision est encore vide'} : il manque <b>${eu(mq, true)}</b>. C'est normal au début, le temps qu'elle se remplisse. D'où vient le reste ?</p>${prec >= mq ? opt('precaution', 'De mon épargne de précaution', `Virez ${eu(mq, true)} de votre livret vers votre compte. Il vous restera ${eu(prec - mq, true)} de côté.`) : ''}${opt('quot', 'De mon quotidien', `Votre quotidien de ${nomMois(k)} passe à ${eu(q - mq, true)}.`)}`);
}
function moisChargeCard() {
  const t = today(), cur = B.debutMois(t), nx = B.moisSuivant(cur);
  const cand = [cur, ...(B.parse(t).getDate() >= 20 ? [nx] : [])].filter(k => k >= debutSuivi() && !lissages()[k]).map(k => moisCharge(moisDe(k))).find(Boolean);
  if (!cand) return '';
  const { m, delta, suite, choix, a, par } = cand, X = blocMois(m), nm = nomMois(m.start), q = quotMois(m.start), apres = quandLibres(X.libres), q1 = X.libres[0] ? quotMois(X.libres[0]) : null;
  const opt = (c, titre, sous, conseil) => `<button class="opt-c" data-act="lisse" data-k="${m.start}" data-c="${c}"><b>${titre}${conseil ? ' <span class="tag">conseillé</span>' : ''}</b><small>${sous}</small></button>`;
  return `<section class="card charge"><h3>📅 ${m.start === cur ? 'Mois chargé' : `${cap(nm)} sera chargé`}</h3><p>En ${nm}, ${X.tombe.length > 1 ? 'tombent' : 'tombe'} ${et(X.tombe.map(t => `« ${esc(t.r.libelle)} » (${eu(t.paye ?? t.prevu, true)}, le ${jo(t.d)})`))}${X.tombe.length > 1 ? `, soit ${eu(X.total, true)}` : ''}. Sans rien changer, il vous reste <b>${eu(q, true)}</b> pour le quotidien en ${nm}${q1 != null ? `, puis ${eu(q1, true)} par mois ${apres}` : ''}.</p><p class="small"><b>Comment voulez-vous faire ?</b></p>
${choix === 'epargne' ? opt('epargne', 'Lisser avec mon épargne', `${eu(a, true)} de moins mis de côté en ${nm} : ${eu(q + a, true)} pour le quotidien. Puis ${eu(par, true)} de plus par mois en ${listeMois(suite)}.`, true) : ''}
${choix === 'precaution' ? opt('precaution', 'Prendre sur mon épargne de précaution', `${eu(a, true)} pris sur votre coussin : ${eu(q + a, true)} pour le quotidien en ${nm}. Puis ${eu(par, true)} par mois pour le reconstituer en ${listeMois(suite)}.`, true) : ''}
${q < 0 ? '' : opt('serrer', 'Serrer mon quotidien', `${eu(q, true)} pour le quotidien en ${nm}${q1 != null ? `, ${eu(q1, true)} par mois ${apres}` : ''}.`, !choix)}${q < 0 && !choix ? '<p class="warn small">Ce mois-ci, votre quotidien ne suffit pas : revoyez ce que vous mettez de côté dans Mon plan.</p>' : ''}<p class="small"><button class="link" data-act="chmig">Pour ne plus avoir de mois chargé : ranger ces charges dans une provision pour charges</button></p></section>`;
}
// Prélèvements réellement passés sur le compte un mois donné (une charge trimestrielle tombe d'un coup) : pour la vérification avec le compte.
const prelReels = m => RECS.filter(r => r.sens === 'sortie' && r.actif !== false && !B.estEpargne(r)).reduce((x, r) => x + B.occurrences(r, m.start, m.next).length * r.montant, 0);
// Épargne et placements : des lignes, automatiques ou à cocher, chacune dans une famille.
const lignesEp = () => RECS.filter(r => B.estEpargne(r) && r.actif !== false);
const lignesProv = () => lignesEp().filter(r => r.categorie === 'provision');
// Une cagnotte : ce qui a été versé ou repris à la main (provisions), plus les versements automatiques, rangés par mois (provAuto).
const cagnotte = rid => ((F.provisions || {})[rid] || 0) + Object.values((F.provAuto || {})[rid] || {}).reduce((x, v) => x + (v || 0), 0);
// Cumul des cagnottes des provisions (vacances, charges…) : réservé, compté à part de l'épargne disponible.
const provTotal = () => RECS.filter(r => B.estEpargne(r) && r.categorie === 'provision').reduce((x, r) => x + Math.max(0, cagnotte(r.id)), 0);
const epPlan = () => lignesEp().reduce((x, r) => x + B.mensuel(r), 0);
// Provision subie : une dépense qui tombera quoi qu'il arrive (charges non mensuelles, impôts à venir). Elle se compte
// avec ce qui est subi, pas avec ce qu'on choisit de mettre de côté. Par défaut : provision pour charges et impôts.
const provSubie = r => r.categorie === 'provision' && (estCh(r) || (r.subie ?? (r.ic || provIc(r.libelle)) === '🏛️'));
const subMois = () => lignesEp().filter(provSubie).reduce((x, r) => x + B.mensuel(r), 0);
const epChoix = () => lignesEp().filter(r => !provSubie(r)).reduce((x, r) => x + B.mensuel(r), 0);
// Une provision pour charges ne peut pas se remplir le mois où elle paie déjà ses charges : son premier versement
// est pour le mois suivant (sinon ce mois-là compterait deux fois les charges).
function epDebut(r) {
  if (r.debut) return r.debut;
  if (!estCh(r) || !r.creeLe) return null;
  const k = B.debutMois(B.key(new Date(r.creeLe)));
  return chEntre(k, B.moisSuivant(k), r).length ? B.moisSuivant(k) : null;
}
// Même règle, quelle que soit la date de création : tant que la provision n'a encore rien payé, un mois dont les charges
// ont été payées autrement (précaution, quotidien) ne lui demande pas de versement.
function epActif(r, k) {
  const d = epDebut(r); if (d && k < d) return false;
  if (!estCh(r) || OPS.some(o => o.provision === r.id && o.chg)) return true;
  return !chEntre(k, B.moisSuivant(k), r).some(x => x.paye);
}
// Premier mois où la provision demande un versement, à partir du mois en cours.
const epDes = r => { let k = B.debutMois(today()); for (let i = 0; i < 13 && !epActif(r, k); i++) k = B.moisSuivant(k); return k; };
// Sur un mois : prévu, réellement fait (automatique ou coché), et montant qui compte dans le plan.
function epBilan(m) {
  let prevu = 0, fait = 0, aCocher = 0, compte = 0;
  for (const r of recsDe(m, lignesEp())) {
    if (!epActif(r, m.start)) continue;
    // Automatique : le montant prévu, sauf si un versement a été coché pour ce mois-là (montant réel, par exemple
    // avant le passage en automatique).
    // Le jour de la ligne a pu changer depuis : on retrouve le versement coché dans le mois, pas seulement à la date exacte.
    if (isAuto(r)) { const D = B.occurrences(r, m.start, m.next), dans = OPS.filter(f => f.recurrenceId === r.id && (f.occ || f.date) >= m.start && (f.occ || f.date) < m.next).sort((a, b) => b.date.localeCompare(a.date)), pris = new Set(), v = D.length ? D.reduce((x, d) => { const o = dans.find(f => f.occ === d && !pris.has(f)) || (D.length === 1 ? dans.find(f => !pris.has(f)) : null); if (o) pris.add(o); return x + (o ? o.montant : r.montant); }, 0) : B.mensuel(r); prevu += B.mensuel(r); fait += v; compte += v; continue; }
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
const reportDe = m => (F.reports || {})[m.start] || 0;
const calcDe = (m, jour) => B.chiffreDuMois({ rev: B.revenusMensuels(recsDe(m)), prel: prelDuMois(m) - ecartsPrel(m) + reportDe(m), epargne: epBilan(m).compte + ajustEp(m), ops: OPS, today: jour, depuis: debutSuivi(), catsRevenus: catsRevenus() });
const calc = () => calcDe(curMois(), today());
// Bilan d'un mois terminé, comme s'il était le dernier jour du mois.
const bilanMois = m => calcDe(m, B.addDays(m.next, -1));
const points = () => F.points || {};
// Dépenses essentielles d'un mois : charges hors plaisir et quotidien essentiel (sans l'épargne).
// Même calcul que le diagnostic (budgets du quotidien seulement), pour que l'objectif de précaution soit partout le même.
const besoin = () => avisData().besoin;
const epargne = () => F.epargne || 0;

/* ---------- l'escalier ---------- */
function marches() {
  const E = F.escalier || {}, bm = besoin(), ep = epargne(), nMois = F.reglages.moisCoussin || 3;
  const objM2 = bm, objM3 = bm * nMois;
  const serie = B.serieMax(OPS, joursSerie());
  // Prochaines charges à couvrir : celles pas encore payées (y compris en retard) qui tombent dans le mois qui suit la première.
  const P = provCh(), chOk = !!P && (P.charges || []).length > 0, nxL = chOk ? chEntre(B.addDays(today(), -45), B.addDays(today(), 400), P).filter(x => !x.paye) : [];
  const nxF = nxL[0], nxG = nxF ? nxL.filter(x => x.d <= B.addDays(nxF.d < today() ? today() : nxF.d, 31)) : [], nxM = nxG.reduce((t, x) => t + x.montant, 0);
  const M = [
    { n: 1, k: 'm1', titre: 'Y voir clair', but: 'Savoir où passe votre argent.', actions: [
      { id: 'revenus', t: 'Renseigner ce qui rentre', auto: RECS.some(r => r.sens === 'entree') },
      { id: 'charges', t: 'Renseigner ce qui part tout seul', auto: RECS.some(r => r.sens === 'sortie') },
      { id: 'quot', t: 'Estimer votre quotidien, poste par poste', auto: Object.keys(F.reglages.budgetsCat || {}).length > 0 },
      { id: 'objectif', t: 'Lire votre diagnostic', auto: !!ls.get('pb-santevu', '') },
      { id: 'sept', t: 'Noter vos dépenses 7 jours d\'affilée (un jour sans dépense compte, s\'il est déclaré)', auto: serie >= 7, prog: `${Math.min(serie, 7)} / 7` },
      { id: 'abos', t: 'Faire le tour de vos abonnements', manual: 'abos' }
    ] },
    // Marche à elle seule, avant toute épargne : les charges qui ne tombent pas tous les mois. Clé de stockage « mc ».
    { n: 2, k: 'mc', titre: 'Zéro mois chargé', but: 'Mettre de côté chaque mois vos charges qui ne tombent pas tous les mois (taxe foncière, copropriété, assurance annuelle…) : votre quotidien reste le même toute l\'année. Avant toute autre épargne.', sans: !!(E.mc || {}).sans, actions: [
      { id: 'liste', t: 'Lister ce que paie votre provision pour charges', manual: 'provch', auto: chOk },
      { id: 'vir', t: 'Programmer le virement automatique vers votre provision', manual: 'chvir', auto: chOk && isAuto(P) },
      { id: 'paye', t: 'Payer une charge avec votre provision, sans toucher au quotidien', auto: !!P && OPS.some(o => o.chg && o.provision === P.id) },
      { id: 'avance', t: nxG.length > 1 ? `Avoir de côté de quoi payer les prochaines charges (${et(nxG.map(x => esc(x.c.l)))})` : 'Avoir de côté de quoi payer la prochaine charge', auto: nxM > 0 && cagnotte(P.id) >= nxM, prog: nxM ? `${eu(Math.max(0, cagnotte(P.id)), true)} / ${eu(nxM, true)}` : '' }
    ] },
    { n: 3, k: 'm2', titre: 'Un mois d\'avance', but: `Mettre de côté un mois de dépenses essentielles, soit ${eu(objM2, true)}, pour ne plus dépendre du découvert.`, obj: objM2, actions: [
      { id: 'auto', t: 'Mettre de côté chaque mois, automatiquement ou en cochant « C\'est fait »', auto: epCoches().length > 0 || lignesEp().some(isAuto) },
      { id: 'noneg', t: 'Finir un mois avec le compte dans le vert', auto: Object.values(points()).some(x => x.vert === true) },
      ...[25, 50, 75, 100].map(p => ({ id: 'p' + p, t: p < 100 ? `Atteindre ${p} % de l'objectif` : 'Atteindre l\'objectif', auto: objM2 > 0 && ep >= objM2 * p / 100 }))
    ] },
    { n: 4, k: 'm3', titre: 'Le coussin', but: `Garder ${nMois} mois de dépenses essentielles de côté, soit ${eu(objM3, true)}, pour faire face aux imprévus.`, obj: objM3, actions: [
      { id: 'mois', t: 'Choisir la taille de votre coussin (3 à 6 mois)', manual: 'mois' },
      { id: 'fiche', t: 'Lire la fiche « Où ranger une épargne de précaution »', manual: 'fiche' },
      { id: 'un', t: 'Atteindre 1 mois', auto: bm > 0 && ep >= bm },
      { id: 'deux', t: 'Atteindre 2 mois', auto: bm > 0 && ep >= bm * 2 },
      { id: 'obj', t: `Atteindre ${nMois} mois`, auto: bm > 0 && ep >= objM3 }
    ] }
  ];
  for (const m of M) {
    const st = (E[m.k] || {}).actions || {};
    m.actions.forEach(a => { a.done = !!st[a.id] || !!a.auto; a.date = st[a.id]; });
    // Marches d'épargne : acquises d'office si l'épargne disponible atteint déjà l'objectif.
    m.acquise = !!m.obj && ep >= m.obj;
    m.done = m.actions.every(a => a.done) || m.acquise || !!m.sans;
    m.ok = (E[m.k] || {}).ok;
    m.parEpargne = !!(E[m.k] || {}).parEpargne;
  }
  return M;
}
const marcheCourante = M => M.find(m => !m.ok) || null;

/* ---------- les pépites (badges), même collection que l'appli enfants ---------- */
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
  ['Réduire', [
    ['baisse1', 'g_marche1', 'Coup de ciseaux', 'Baisser un budget du quotidien dans « Y arriver »'],
    ['coupe', 'g_perdu', 'Coupé net', 'Mettre un poste du quotidien à zéro'],
    ['red100', 'g_p10', 'Cent euros trouvés', 'Baisser ses budgets du quotidien de 100 € par mois'],
    ['red300', 'g_kilo3', 'Trois cents euros trouvés', 'Baisser ses budgets du quotidien de 300 € par mois'],
    ['tenu1', 'g_trois', 'Baisse tenue', 'Finir un mois sous chaque budget baissé'],
    ['tenu3', 'g_parfait', 'Trois mois tenus', '3 mois d\'affilée sous chaque budget baissé'],
    ['boucle', 'g_guim3', 'Objectif bouclé', 'Avoir un plan qui permet son objectif d\'épargne']]],
  ['L\'escalier', [
    ['m1', 'lecon1', 'Y voir clair', 'Franchir la marche 1'],
    ['mc', 'g_marche3', 'Zéro mois chargé', 'Franchir la marche 2'],
    ['m2', 'projet0', 'Un mois d\'avance', 'Franchir la marche 3'],
    ['m3', 's78', 'Le coussin', 'Franchir la marche 4']]],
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
const PEP = Object.fromEntries(PEPS.flatMap(([, l]) => l.map(([id, mat, t, c]) => [id, { id, mat, t, c }])));
const pepSVG = (id, cls = 'pep') => `<svg class="${cls}" viewBox="2 8 60 52" aria-hidden="true">${matSVG(MATS[PEP[id].mat])}</svg>`;
const mystPep = (cls = 'pep') => `<svg class="${cls}" viewBox="2 8 60 52" aria-hidden="true">${mystSVG()}</svg>`;
function pepCheck() {
  const E = F.escalier || {}, M = marches(), bm = besoin(), ep = epargne();
  const manual = OPS.filter(o => o.sens === 'sortie' && B.estNotee(o));
  const serie = B.serieMax(OPS, joursSerie()), es = epSerie(), faits = epCoches();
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
    ...Object.fromEntries(M.map(m => [m.k, !!m.ok])),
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
  updateDoc0(fRef(), up).catch(console.error).finally(() => { pepSyncing = false; });
  pepQueue.push(...nw);
}
function showPepites() { if (marcheQ && !sheet && unlocked) { sheet = { t: 'marche', ns: marcheQ }; marcheQ = null; return; } if (pepQueue.length && !sheet && unlocked) { sheet = { t: 'peps', ids: [...new Set(pepQueue)] }; pepQueue = []; } }

// Enregistre les actions automatiques une fois atteintes (une action gagnée reste gagnée) et les marches franchies.
let provSync = false;
// Une provision automatique se remplit le jour du versement, sans attendre le point du mois. Un montant par mois, toujours
// réécrit à l'identique : deux appareils ouverts en même temps ne peuvent pas verser deux fois.
function syncProv() {
  if (!F || !opsOk || !recsOk || provSync) return;
  const up = {}, cur = B.debutMois(today()), m0 = B.debutMois(debutSuivi());
  for (const r of RECS.filter(x => B.estEpargne(x) && x.categorie === 'provision' && x.actif !== false)) {
    const deja = (F.provAuto || {})[r.id] || {}, ne = r.creeLe ? B.debutMois(B.key(new Date(r.creeLe))) : '';
    for (let k = m0 > ne ? m0 : ne; k <= cur; k = B.moisSuivant(k)) {
      const p = points()[k] || {}, m = moisDe(k); if (p.fait && !p.v) continue; // mois clos avant la v2.61 : déjà versé au point du mois
      const manuel = OPS.some(o => o.recurrenceId === r.id && (o.occ || o.date) >= m.start && (o.occ || o.date) < m.next);
      if (!isAuto(r) && !manuel) continue;
      const q = RM(r, m), v = !manuel && q && epActif(r, k) ? B.verseAuto(q, OPS, m, today()) : 0;
      if (v ? (deja[k] == null || ((k === cur || r.frequence === 'hebdomadaire') && deja[k] !== v)) : deja[k] != null && (manuel || k === cur)) up[`provAuto.${r.id}.${k}`] = v || deleteField();
    }
  }
  if (Object.keys(up).length) { provSync = true; updateDoc0(fRef(), up).catch(console.error).finally(() => { provSync = false; }); }
}
// Avant la v2.61, un versement coché puis passé en automatique était compté deux fois au point du mois. On le montre, la personne décide.
function doublons() {
  const L = [];
  for (const [k, p] of Object.entries(points())) {
    if (!p.fait || p.v) continue;
    for (const r of lignesEp()) {
      const prov = r.categorie === 'provision', prec = (B.FAMILLES[r.categorie] || {}).precaution, v = B.mensuel(r);
      if (!isAuto(r) || !(prov ? p.autoProv : prec && (p.autoEp || 0) >= v) || (p.dbl || {})[r.id]) continue;
      const o = B.coche(r, OPS, moisDe(k)); if (o) L.push({ k, r, v, o, prov });
    }
  }
  return L;
}
function doublonCard() {
  const L = doublons(); if (!L.length) return '';
  return `<section class="card"><h3>Un versement compté deux fois ?</h3><p class="small">Vous l'aviez coché, puis le point du mois l'a ajouté une seconde fois. C'était une erreur de l'appli, corrigée depuis. Vérifiez avec votre livret.</p>${L.map(({ k, r, v, o, prov }) => `<div class="dbl"><p><b>${esc(r.libelle)}</b><br><span class="soft small">${money(o.montant, '', true)} cochés en ${nomMois(k)}, puis ${money(v, '', true)} ajoutés en trop. Total affiché : ${money(prov ? cagnotte(r.id) : epargne(), '', true)}.</span></p><div class="row"><button class="btn sm" data-act="dblret" data-k="${k}" data-id="${r.id}">Retirer ${eu(v, true)}</button><button class="btn ghost sm" data-act="dblok" data-k="${k}" data-id="${r.id}">C'est juste</button></div></div>`).join('')}</section>`;
}
let syncing = false, marcheQ = null;
function syncEscalier() {
  if (!F || syncing || !fLoaded) return;
  const M = marches(), up = {};
  const nouv = [];
  let prevOk = true;
  for (const m of M) {
    const st = ((F.escalier || {})[m.k] || {}).actions || {};
    for (const a of m.actions) if (a.auto && !st[a.id]) up[`escalier.${m.k}.actions.${a.id}`] = today();
    // Les marches d'habitudes se franchissent dans l'ordre ; celles d'épargne dès que l'objectif est atteint.
    if (m.done && !m.ok && (prevOk || m.acquise)) {
      up[`escalier.${m.k}.ok`] = today();
      if (m.acquise && !m.actions.every(a => a.done)) up[`escalier.${m.k}.parEpargne`] = true;
      nouv.push(m.k);
    }
    prevOk = prevOk && (m.ok || nouv.includes(m.k));
  }
  if (Object.keys(up).length) { syncing = true; updateDoc0(fRef(), up).catch(console.error).finally(() => { syncing = false; }); }
  if (nouv.length) { if (!sheet) sheet = { t: 'marche', ns: nouv }; else marcheQ = nouv; }
}

function afterData() {
  if (F && pendingAdd && unlocked) { pendingAdd = false; openPad({ via: 'raccourci' }); history.replaceState(null, '', location.pathname + location.hash); }
  if (F && pendingImp && unlocked && opsOk && recsOk) { pendingImp = false; history.replaceState(null, '', location.pathname + location.hash); importPartage(); }
  // Les objectifs du profil ne servent plus : on efface ce qui avait été enregistré.
  if (F && F.profil) updateDoc0(fRef(), { profil: deleteField() }).catch(() => {});
  if (F && !calcInit) { calcInit = true;  }
  if (F && opsOk && recsOk) { migrerEpargne(); maybeGuide(); syncEscalier(); syncProv(); syncPepites(); showPepites(); syncPocheReel(); cadNom(); }
  render();
}

/* ---------- premier lancement ---------- */
const MOISL = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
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
// La ligne « Abonnements » du premier lancement : un total, à détailler ensuite sans compter deux fois.
const aboGlobal = () => RECS.find(r => r.sens === 'sortie' && r.categorie === 'abonnements' && r.actif !== false && (r.frequence || 'mensuelle') === 'mensuelle' && /^abonnements?$/i.test((r.libelle || '').trim()));
const ABOS = ['Streaming vidéo', 'Musique', 'Amazon Prime', 'Stockage en ligne', 'Assistant IA', 'Presse', 'Salle de sport', 'Box TV', 'Jeux vidéo', 'Applis', 'Dons mensuels'];
const RCATS = ['loyers', 'allocations', 'salaire', 'autre'];
const XCATS = ['logement', 'immolocatif', 'remboursement', 'energie', 'assurances', 'transport', 'enfants', 'sante', 'telecom', 'abonnements', 'impots', 'divers'];
function newOb() {
  return { obv: 2, step: 0, paie: '', jour: '5', paie2: '', jour2: '5', ch: Object.fromEntries(CHARGES.map(c => [c.k, { on: false, m: '', j: String(c.j) }])), extra: [], nm: [], pcInit: '', rin: [], pl: [], kids: false, vc: {}, ep: '', rep: null, vir: null, ok: false, err: '' };
}
// Le brouillon du premier lancement est gardé sur le téléphone : une mise à jour ou un rechargement ne l'efface pas.
const obKey = () => 'pb-ob-' + (user ? fid() : '');
function saveOb() { if (ob && user) ls.set(obKey(), JSON.stringify({ ...ob, err: '' })); }
function loadOb() { try { const o = JSON.parse(ls.get(obKey(), '') || 'null'); return o && o.ch ? { ...newOb(), ...o, ...(o.obv ? {} : { obv: 2, step: o.step >= 5 ? o.step - 1 : o.step }), ch: { ...newOb().ch, ...o.ch }, extra: o.extra || [], rin: o.rin || [], pl: o.pl || [], vc: o.vc || {} } : null; } catch (e) { return null; } }
// Argent de poche repris de l'appli enfants : paie hebdomadaire de chaque enfant, ramenée au mois.
// Enfants exclus du calcul : par défaut ceux en mode test dans l'appli enfants ; modifiable dans le budget.
const pocheExclus = () => (F ? F.reglages.pocheExclus : ob?.pocheExclus) ?? (KIDS || []).filter(k => k.test).map(k => k.id);
const kidsInclus = () => (KIDS || []).filter(k => !pocheExclus().includes(k.id));
const pocheMois = () => Math.round(kidsInclus().reduce((s, k) => s + k.weekly * 100, 0) * 52 / 12);
const kidsChecks = act => (KIDS || []).map(k => `<label class="chk kidc"><input type="checkbox" data-act="${act}" data-id="${esc(k.id)}" ${pocheExclus().includes(k.id) ? '' : 'checked'}><span>${esc(k.name)} · ${eu(Math.round(k.weekly * 100))} par semaine${k.test ? ' <small class="tag">mode test</small>' : ''}</span></label>`).join('');
// Plan : tant qu'on n'a pas un mois entier de vrais versements, la paie hebdomadaire ramenée au mois ;
// ensuite, la moyenne de ce qui a vraiment été versé les 3 derniers mois complets (paie, bonus, bourse compris).
function pocheMoyenne() {
  const dep = F?.reglages?.pocheReel; if (!dep) return null;
  const mois = []; let m = B.debutMois(today());
  for (let i = 0; i < 3; i++) { const avant = B.moisPrecedent(m); if (avant < B.debutMois(dep) || (avant === B.debutMois(dep) && dep > avant)) break; mois.push(avant); m = avant; }
  if (!mois.length) return null;
  const tot = OPS.filter(o => o.via === 'cagnotte' && mois.some(x => o.date >= x && o.date < B.moisSuivant(x))).reduce((t, o) => t + o.montant, 0);
  return Math.round(tot / mois.length);
}
function syncPoche() {
  if (!F || !KIDS || !KIDS.length) return;
  const r = RECS.find(x => x.lienPepite), m = pocheMoyenne() ?? pocheMois();
  if (r && r.montant !== m) updateDoc0(doc(col('recurrences'), r.id), { montant: m }).catch(() => {});
}
/* Argent de poche réellement versé, repris de C'est Pépite Cagnotte (lecture seule).
   Chaque « C'est donné » (porte-monnaie) et « C'est rangé » (tirelire) touché dans Cagnotte, et chaque pièce donnée à un enfant
   de l'espace petit, devient ici une dépense « Argent de poche », à la date du geste : plus rien à cocher.
   L'argent reçu de quelqu'un d'autre que les parents (grands-parents, amis) ne compte pas : il ne sort pas de votre poche.
   Les opérations ont un identifiant fixe (pas de doublon d'un appareil à l'autre) et sont des écritures automatiques. */
function ecouterEnfants() {
  if (!user) return;
  const want = new Set((KIDS || []).map(k => k.id));
  for (const id of Object.keys(kevSubs)) if (!want.has(id)) { kevSubs[id](); delete kevSubs[id]; delete KEV[id]; }
  for (const k of KIDS || []) if (!kevSubs[k.id]) kevSubs[k.id] = onSnapshot(doc(db, 'familles', user.uid, 'enfants', k.id), sn => { KEV[k.id] = sn.exists() ? (sn.data().events || []) : []; syncPocheReel(); }, () => { KEV[k.id] = null; });
}
const deParents = e => e.fromParents || (!('fromParents' in e) && /papa|maman|parent|nous|p[eè]re|m[eè]re/i.test(e.from || ''));
function pocheVerse(k, evs) {
  const out = []; let tiers = 0; // argent de tiers donné aux parents, en attente d'être mis de côté
  for (const e of [...evs].filter(e => e && e.d).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0)) {
    if (k.petit) { if (e.t === 'pdon' && e.amount > 0) out.push([e, e.amount]); continue; }
    if (e.t === 'recu' && !e.pending && !e.refused) { if (deParents(e)) { if (e.dep > 0) out.push([e, e.dep]); } else tiers += e.inv || 0; }
    else if (e.t === 'donne' && e.amount > 0) out.push([e, e.amount]);
    else if (e.t === 'vire' && e.amount > 0) { const ex = Math.min(tiers, e.amount); tiers -= ex; if (e.amount - ex > 0.004) out.push([e, e.amount - ex]); }
  }
  return out.map(([e, m]) => ({ id: ('cag_' + k.id + '_' + e.t + '_' + e.d).replace(/[^A-Za-z0-9_-]/g, ''), date: B.key(new Date(e.d)), m: Math.round(m * 100) }));
}
let pocheEnCours = false;
async function syncPocheReel() {
  if (!F || !opsOk || !recsOk || !user || pocheEnCours || fid() === undefined) return;
  const r = RECS.find(x => x.lienPepite && x.actif !== false); if (!r) return;
  pocheEnCours = true;
  try {
    if (!F.reglages.pocheReel) { const d = today(); F.reglages.pocheReel = d; await updateDoc0(fRef(), { 'reglages.pocheReel': d }); } // on part d'aujourd'hui : le passé reste tel quel
    const dep = F.reglages.pocheReel, ex = new Set(pocheExclus()), faites = OPS.filter(o => o.via === 'cagnotte');
    for (const k of KIDS || []) {
      if (ex.has(k.id) || !Array.isArray(KEV[k.id])) continue;
      const L = pocheVerse(k, KEV[k.id]).filter(x => x.date >= dep), ids = new Set(L.map(x => x.id));
      for (const x of L) {
        if (pocheFait.has(x.id) || faites.some(o => o.id === x.id)) continue;
        pocheFait.add(x.id);
        const occ = B.occurrences(r, B.debutMois(x.date), B.moisSuivant(x.date))[0];
        await setDoc0(doc(col('operations'), x.id), { sens: 'sortie', montant: x.m, categorie: 'enfants', date: x.date, note: `Argent de poche · ${k.name}`, kid: k.id, ...(occ ? { recurrenceId: r.id, occ } : {}), auteur: user.uid, creeLe: Date.now(), via: 'cagnotte' });
      }
      // Un don annulé dans Cagnotte (pièce reprise par erreur) disparaît aussi d'ici.
      for (const o of faites) if (o.kid === k.id && o.date >= dep && !ids.has(o.id)) { pocheFait.delete(o.id); await deleteDoc0(doc(col('operations'), o.id)); }
    }
  } catch (e) { console.error(e); } finally { pocheEnCours = false; }
}
function obNums() {
  const rev = (parseEuro(ob.paie) || 0) + (parseEuro(ob.paie2) || 0) + (ob.rin || []).reduce((s, x) => s + (parseEuro(x.m) || 0), 0);
  const fixes = CHARGES.filter(c => ob.ch[c.k].on && (!c.kid || ob.kids)).reduce((s, c) => s + (c.k === 'poche' && KIDS?.length ? pocheMois() : parseEuro(ob.ch[c.k].m) || 0), 0) + ob.extra.reduce((s, x) => s + (parseEuro(x.m) || 0), 0);
  return { rev, fixes: fixes + obNmMois() };
}
// Charges qui ne tombent pas tous les mois, saisies au premier lancement : leur part mensuelle, c'est la provision pour charges.
const obNmMois = () => (ob.nm || []).reduce((s, x) => s + Math.round((parseEuro(x.m) || 0) / (x.f === 'annuelle' ? 12 : 3)), 0);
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
  const now = Date.now(), b = writeBatch(db), nm = (ob.nm || []).filter(x => parseEuro(x.m)), pcRef = nm.length ? doc(col('recurrences')) : null;
  b.set(fRef(), {
    membres: [user.uid], familleEnfants: '', creeLe: now, version: VERSION,
    consentement: { date: now, version: PRIVACY_VERSION },
    reglages: { jourPaie: jour, cycle: 'paie', repartition: rep, moisCoussin: 3, virement: 0, epV2: true, vieCourante: vcTotal(ob.vc), budgetsCat: vcToCents(ob.vc), envMap: {}, pocheExclus: pocheExclus(), ...(ob.lg ? { logement: ob.lg } : {}) },
    ancrage: { solde: 0, ts: now },
    epargne: parseEuro(ob.ep) || 0, escalier: {}, statsOff: false, ...(pcRef && parseEuro(ob.pcInit) ? { provisions: { [pcRef.id]: parseEuro(ob.pcInit) } } : {})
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
  // Charges qui ne tombent pas tous les mois : une provision pour charges, à cocher tant que le virement automatique n'est pas déclaré.
  if (pcRef) { const ch = nm.map(x => ({ id: newId() + nm.indexOf(x), l: (x.l || '').trim() || 'Charge', m: parseEuro(x.m), f: x.f === 'annuelle' ? 'annuelle' : 'trimestrielle', mo: Math.min(12, Math.max(1, parseInt(x.mo, 10) || 1)), j: Math.min(31, Math.max(1, parseInt(x.j, 10) || 1)), cat: x.cat || 'divers' }));
    b.set(pcRef, { libelle: 'Provision pour charges', sens: 'sortie', montant: chMens(ch), categorie: 'provision', frequence: 'mensuelle', jour, actif: true, manuel: true, pourCharges: true, charges: ch, creeLe: now }); }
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
  openPad({ buf: inEuro(op.montant), sens: op.sens === 'entree' ? 'entree' : op.sens === 'epargne' ? 'sortie' : 'sortie', date: op.date, note: op.note || '', editId: op.id, cat: op.sens === 'epargne' ? 'epargne' : op.categorie, env: op.env || null, prov: op.provision || null, pour: op.pour || null, av: !!op.avance, qui: op.avance || '' });
}
// D'où sort l'argent d'une dépense hors quotidien : une provision, ou l'épargne de précaution (pour un imprévu).
const fondsPath = k => k === 'precaution' ? 'epargne' : `provisions.${k}`;
// Épargne déclarée (« Mettre à jour ») : elle tient déjà compte de tout ce qui a été noté avant. Corriger ou supprimer
// une opération plus ancienne corrige l'historique, pas ce solde.
const epFige = o => !!(o && F.epargneT && (o.creeLe || 0) < F.epargneT);
// Une dépense passée sur la précaution après la déclaration du solde (provT) a bien été déduite : on peut la rendre.
const precFige = o => epFige(o) && !o.provT;
// Reprises sur la précaution d'un mois, pas encore virées du livret vers le compte.
const precAVirer = m => OPS.filter(o => o.provision === 'precaution' && o.provT && o.sens === 'sortie' && o.date >= m.start && o.date < m.next && o.date >= debutSuivi() && !o.precVir);
// Rendre à la précaution des dépenses qu'on lui avait fait payer : elles reviennent sur le quotidien, et on ne le redemande plus.
async function precRendre(L) {
  let t = 0;
  for (const o of L) { const rend = !!(o.provT || o.chg || !epFige(o)); if (rend) t += o.montant; await updateDoc(doc(col('operations'), o.id), { provision: null, provT: deleteField(), precVir: deleteField(), quot: true, ...(rend ? {} : { precGele: true }) }); }
  if (t) await updateDoc(fRef(), { epargne: increment(t) });
  return t;
}
function precCard() {
  const L = precAVirer(curMois()); if (!L.length) return '';
  const t = L.reduce((x, o) => x + o.montant, 0), nom = o => o.note ? `« ${esc(o.note)} »` : (B.CATS[o.categorie] || B.CATS.divers).label;
  return `<section class="card"><h3>💸 ${eu(t, true)} à virer de votre précaution</h3><p class="small">Ces dépenses sont payées avec votre épargne de précaution : votre quotidien ne les porte pas. L'argent doit donc passer de votre livret à votre compte, sinon votre compte aura ${eu(t, true)} de moins que prévu.</p>${L.map(o => `<div class="ppl"><span class="cic">${(B.CATS[o.categorie] || B.CATS.divers).ic}</span><span><b>${nom(o)}</b><small>${dShort(o.date)} · ${eu(o.montant, true)}</small></span><button class="btn ghost sm" data-act="precrend" data-id="${o.id}">Garder sur mon quotidien</button></div>`).join('')}<div class="row"><button class="btn sm" data-act="precvir">Virement fait</button></div></section>`;
}
// Épargne cochée (précaution ou provision) : son montant est déjà dans le solde de côté. La modifier ou la supprimer le corrige.
function epCochePath(o) {
  const r = o && o.recurrenceId && RECS.find(x => x.id === o.recurrenceId); if (!r || !B.estEpargne(r)) return null;
  return (B.FAMILLES[r.categorie] || {}).precaution ? 'epargne' : r.categorie === 'provision' ? `provisions.${r.id}` : null;
}
// Titres-restaurant : un porte-monnaie à part, crédité chaque mois. Son solde se calcule (crédits depuis l'activation
// moins dépenses payées avec), rien n'est stocké : une dépense payée avec ne pèse pas sur le quotidien.
const stocke = k => k && k !== 'tickets';
const ticketsOn = () => (F?.reglages?.tickets || 0) > 0;
// Solde = solde déclaré le jour d'activation (ou du dernier recalage) + un crédit chaque 1er du mois suivant − ce qui a été payé avec depuis.
function ticketsSolde() {
  const r = F.reglages || {}; if (!r.tickets || !r.ticketsD) return 0;
  let n = 0; for (let k = B.moisSuivant(B.debutMois(r.ticketsD)); k <= B.debutMois(today()); k = B.moisSuivant(k)) n++;
  return (r.ticketsInit ?? r.tickets) + n * r.tickets - OPS.filter(o => o.provision === 'tickets' && o.sens === 'sortie' && o.date >= r.ticketsD).reduce((x, o) => x + o.montant, 0);
}
const TICKCATS = ['courses', 'midi', 'sorties'];
// Plafond d'utilisation par jour (25 € en France par défaut, réglable) : ce qui reste utilisable ce jour-là.
const ticketsPlaf = () => F.reglages.ticketsJour || 2500;
const ticketsJour = (d, sauf) => Math.max(0, Math.min(ticketsSolde() + (sauf ? sauf.montant : 0), ticketsPlaf() - OPS.filter(o => o.provision === 'tickets' && o.sens === 'sortie' && o.date === d && o !== sauf).reduce((x, o) => x + o.montant, 0)));
const fondsLbl = k => k === 'tickets' ? 'vos titres-restaurant' : k === 'precaution' ? 'votre épargne de précaution' : `« ${esc(RECS.find(r => r.id === k)?.libelle || 'une provision')} »`;
/* ---------- avances à se faire rembourser ----------
   Une dépense avancée pour quelqu'un (resto pour un ami, frais pour l'employeur) porte avance: 'Julien'. Hors quotidien tant
   qu'elle est attendue. Le remboursement est une rentrée liée (avM : la part qui solde, avIds : sa répartition), qui n'est pas un revenu. */
const avReste = o => o.montant - (o.rendu || 0);
const avOuvertes = () => OPS.filter(B.avOuverte).sort((a, b) => a.date.localeCompare(b.date));
function avParQui() { const g = {}; for (const o of avOuvertes()) (g[o.avance] = g[o.avance] || []).push(o); return Object.entries(g).map(([qui, L]) => ({ qui, L, t: L.reduce((x, o) => x + avReste(o), 0) })).sort((a, b) => b.t - a.t); }
const avNoms = () => [...new Set(OPS.filter(o => o.avance).map(o => o.avance))].slice(0, 8);
// Répartit un remboursement sur les avances de qui (ou sur celles données), les plus anciennes d'abord.
function avAppliquer(b, qui, m, ids) {
  const L = avOuvertes().filter(o => ids ? ids.includes(o.id) : o.avance === qui), parts = {}; let r = m;
  for (const o of L) { if (r <= 0) break; const p = Math.min(r, avReste(o)); parts[o.id] = p; r -= p; b.update(doc(col('operations'), o.id), { rendu: increment(p) }); }
  return { avM: m - r, avIds: parts };
}
async function avRendre(qui, m, { ids, date, note } = {}) {
  const avant = avOuvertes().filter(o => ids ? ids.includes(o.id) : o.avance === qui).reduce((x, o) => x + avReste(o), 0), b = writeBatch(db), lien = avAppliquer(b, qui, m, ids), ref = doc(col('operations'));
  b.set(ref, { sens: 'entree', montant: m, categorie: 'rembourse', date: date || today(), note: (note || `Avance remboursée : ${ids && ids.length === 1 ? avTitre(OPS.find(o => o.id === ids[0]) || { avance: qui }) : qui}`).slice(0, 140), avQui: qui, ...lien, provision: null, auteur: user.uid, creeLe: Date.now(), via: 'pave' });
  await b.commit();
  const reste = avant - lien.avM;
  flash(`Avance remboursée · ${eu(m)}`, lien.avM < m ? `${eu(lien.avM)} soldent l'avance, ${eu(m - lien.avM)} comptés en rentrée.` : reste > 0 ? `Il reste ${eu(reste)} à récupérer sur cette avance.` : 'Avance soldée.', { act: 'undo', id: ref.id, avIds: lien.avIds });
}
async function avDefaire(avIds) { if (!avIds) return; const b = writeBatch(db); let n = 0; for (const [id, p] of Object.entries(avIds)) if (OPS.some(x => x.id === id)) { b.update(doc(col('operations'), id), { rendu: increment(-p) }); n++; } if (n) await b.commit(); }
// Une ligne par avance : chacune est remboursée à son rythme.
const AV_ANON = 'Quelqu\'un';
const avTitre = o => o.avance !== AV_ANON ? o.avance : (o.note || catLbl(o).label);
const avSous = o => [o.avance !== AV_ANON && o.note ? esc(o.note) : '', `du ${dShort(o.date)}`, o.rendu ? `${eu(o.rendu, true)} déjà remboursés` : '', B.diffDays(o.date, today()) >= 30 ? `depuis ${B.diffDays(o.date, today())} jours` : ''].filter(Boolean).join(' · ');
function avCard() {
  const L = avOuvertes(); if (!L.length) return '';
  const tot = L.reduce((x, o) => x + avReste(o), 0);
  return `<section class="card"><h3>↪️ À récupérer : ${eu(tot, true)}</h3>${L.map(o => `<div class="ppl"><span class="cic">↪️</span><span><b>${esc(avTitre(o))} · ${eu(avReste(o), true)}</b><small>${avSous(o)}</small></span><button class="btn sm" data-act="avun" data-id="${o.id}">Remboursé</button></div>`).join('')}<p class="small"><button class="link" data-act="avs">Remboursé en partie ou jamais ?</button></p></section>`;
}
function avSheet() {
  const L = avOuvertes(); if (!L.length) return simpleSheet('À récupérer', '<p>Plus rien à récupérer.</p>');
  return simpleSheet('À récupérer', `<p class="soft small">Remboursé en partie : notez la rentrée, Pépite la déduit de l'avance. Jamais remboursé : la somme revient sur le quotidien du mois de la dépense.</p>${L.map(o => `<div class="ppl"><span class="cic">${catLbl(o).ic}</span><span><b>${esc(avTitre(o))} · ${eu(avReste(o), true)}</b><small>${avSous(o)}</small></span></div><div class="row"><button class="btn ghost sm" data-act="avpart" data-id="${o.id}">En partie</button><button class="btn ghost sm danger" data-act="avperdu" data-id="${o.id}">${arm === 'avperdu' + o.id ? 'Confirmer' : 'Jamais remboursée'}</button><button class="btn sm" data-act="avun" data-id="${o.id}">Remboursée</button></div>`).join('')}`);
}
// Cadeau ou don reçu : on décide tout de suite de sa place, avant qu'il se dilue dans le mois.
function cadeauSheet() {
  const m = sheet.m, h = Math.round(m / 200) * 100, mo = nomMois(today());
  const opt = (v, t, sub) => `<button class="opt-c" data-act="cadeau" data-v="${v}"><b>${t}</b><small>${sub}</small></button>`;
  const c = sheet.c || 'cadeau', ic = (B.CATS_IN[c] || B.CATS_IN.autre).ic;
  return simpleSheet(`${ic} ${eu(m, true)} reçus en plus`, `<p class="small">${c === 'cadeau' ? 'Un cadeau' : c === 'prime' ? 'Une prime' : 'Un revenu en plus'} se dilue vite dans les dépenses du mois. Que voulez-vous en faire ?</p>${opt('tout', 'Tout mettre de côté', `${eu(m, true)} ajoutés à votre épargne. Votre quotidien ne bouge pas.`)}${m >= 2000 ? opt('moitie', 'Moitié, moitié', `${eu(h, true)} de côté, ${eu(m - h, true)} de plus à dépenser en ${mo}.`) : ''}${opt('mois', 'Le garder pour ce mois-ci', `${eu(m, true)} de plus à dépenser en ${mo}.`)}`);
}
async function savePad(cat) {
  // Dépense rattachée à un anniversaire ou à Noël depuis le pavé : quelle que soit sa catégorie (courses, fête…), la provision la paie.
  if (padS.cadQ && !padS.cad && !padS.editId && padS.sens === 'sortie') { const r = cadRec(); padS.cad = padS.cadQ; if (padS.prov === undefined && r && cagnotte(r.id) > 0) padS.prov = r.id; } // sauf si « Payé avec » a été changé à la main
  const m = B.toCents(padS.buf);
  if (!m) { flash('Indiquez d\'abord un montant.'); return; }
  const sens = cat === 'epargne' ? 'epargne' : padS.sens;
  const av = sens === 'sortie' && padS.av ? ((padS.qui || '').trim().slice(0, 40) || 'Quelqu\'un') : null;
  const prov = sens === 'sortie' && !av && padS.prov && (padS.prov === 'precaution' || (padS.prov === 'tickets' && ticketsOn()) || RECS.some(r => r.id === padS.prov)) ? padS.prov : null;
  const data = { sens, montant: m, categorie: cat, date: padS.date, note: padS.note.trim().slice(0, 140), provision: prov, avance: av, pour: sens === 'entree' && cat === 'rembourse' && padS.pour && B.CATS[padS.pour] ? padS.pour : null, env: sens === 'sortie' && padS.env && padS.env !== (envMap()[cat] || (B.CATS[cat] || {}).env) ? padS.env : null, ...(padS.cad && !padS.editId && sens === 'sortie' ? { cad: padS.cad, ...(padS.cadP && /^noel\|/.test(padS.cad) ? { cadP: padS.cadP } : {}) } : {}) };
  const lbl = data.pour ? catLbl(data).label : cat === 'epargne' ? B.CAT_EPARGNE.label : (B.CATS[cat] || B.CATS_IN[cat] || {}).label || cat;
  try {
    if (padS.editId) {
      const old = OPS.find(o => o.id === padS.editId);
      await updateDoc(doc(col('operations'), padS.editId), data);
      { const fg = (old?.provision === 'precaution' && precFige(old)) || (old?.precGele && prov === 'precaution'), net = {}; if (old?.provision && !fg) net[old.provision] = (net[old.provision] || 0) + old.montant; if (prov && !(fg && prov === 'precaution')) net[prov] = (net[prov] || 0) - m; const up = Object.fromEntries(Object.entries(net).filter(([k, v]) => v && stocke(k)).map(([k, v]) => [fondsPath(k), increment(v)])); if (Object.keys(up).length) await updateDoc(fRef(), up);
        if (prov === 'precaution' && old?.precGele) await updateDoc(doc(col('operations'), padS.editId), { precGele: deleteField(), quot: deleteField() });
        else if (prov === 'precaution' && old?.provision !== 'precaution') await updateDoc(doc(col('operations'), padS.editId), { provT: Date.now() });
        else if (prov !== 'precaution' && old?.provision === 'precaution') await updateDoc(doc(col('operations'), padS.editId), { provT: deleteField(), precVir: deleteField() }); }
      if (epFige(old)) { /* solde déclaré après coup : on n'y touche pas */ }
      else if (old && old.sens === 'epargne' && sens !== 'epargne') updateDoc(fRef(), { epargne: increment(-old.montant) });
      else if (old && sens === 'epargne') updateDoc(fRef(), { epargne: increment(m - (old.sens === 'epargne' ? old.montant : 0)) });
      const cp0 = epCochePath(old), cp = cp0 === 'epargne' && epFige(old) ? null : cp0; if (cp && m !== old.montant) updateDoc(fRef(), { [cp]: increment(m - old.montant) });
      sheet = null; flash('Modifié', cp && m !== old.montant ? `${cp === 'epargne' ? 'Votre épargne de précaution' : 'Votre provision'} est ajustée de ${m > old.montant ? '+' : '−'}${eu(Math.abs(m - old.montant), true)}.` : '');
    } else if (sens === 'entree' && padS.avQui) {
      sheet = null; await avRendre(padS.avQui, m, { ids: padS.avIds, date: padS.date, note: padS.note.trim() || undefined });
    } else if (data.cad && prov && RECS.some(r => r.id === prov) && m > cagnotte(prov)) {
      // Plus que la cagnotte : elle paie ce qu'elle a, le reste va sur le quotidien.
      const t = Math.max(0, cagnotte(prov)), base = { ...data, auteur: user.uid, creeLe: Date.now(), via: padS.via };
      if (t) { await addDoc(col('operations'), { ...base, montant: t }); await updateDoc(fRef(), { [fondsPath(prov)]: increment(-t) }); }
      await addDoc(col('operations'), { ...base, montant: m - t, provision: null, quot: true });
      usage('saisies'); sheet = null; flash(`Cadeau noté · ${eu(m)}`, `${t ? `${eu(t)} payés par votre provision, ` : ''}${eu(m - t)} sur votre quotidien.`);
    } else if (prov === 'tickets' && m > ticketsJour(padS.date)) {
      // Plus cher que le solde ou que le plafond du jour : la part en titres, le reste sur le quotidien.
      const t = ticketsJour(padS.date), base = { ...data, auteur: user.uid, creeLe: Date.now(), via: padS.via };
      if (t) await addDoc(col('operations'), { ...base, montant: t });
      await addDoc(col('operations'), { ...base, montant: m - t, provision: null });
      usage('saisies', padS.via === 'raccourci' ? { raccourci: increment(1) } : {});
      sheet = null;
      flash(`${lbl} · ${eu(m)}`, t ? `Dont ${eu(t)} en titres-restaurant${t === ticketsPlaf() || ticketsSolde() > t ? ` (plafond de ${eu(ticketsPlaf(), true)} par jour)` : ''} et ${eu(m - t)} sur votre quotidien.` : ticketsSolde() > 0 ? `Plafond de ${eu(ticketsPlaf(), true)} par jour atteint : la dépense est comptée sur votre quotidien.` : 'Plus de titres-restaurant disponibles : la dépense est comptée sur votre quotidien.');
    } else {
      const ref = await addDoc(col('operations'), { ...data, auteur: user.uid, creeLe: Date.now(), via: padS.via, ...(prov === 'precaution' ? { provT: Date.now() } : {}) });
      if (sens === 'epargne') updateDoc(fRef(), { epargne: increment(m) });
      if (stocke(prov)) updateDoc(fRef(), { [fondsPath(prov)]: increment(-m) });
      usage('saisies', padS.via === 'raccourci' ? { raccourci: increment(1) } : {});
      sheet = null;
      // Une rentrée qui n'était pas prévue (cadeau, prime, autre revenu) : on décide tout de suite où elle va.
      if (sens === 'entree' && ['cadeau', 'prime', 'autre'].includes(cat) && !data.recurrenceId) { sheet = { t: 'cadeau', m, c: cat }; render(); return; }
      const tk = !prov && !av && sens === 'sortie' && ticketsOn() && TICKCATS.includes(cat) ? Math.min(m, ticketsJour(data.date)) : 0;
      flash(`${lbl} · ${eu(m)}`, av ? `Avance à récupérer auprès de ${av} : elle ne compte pas dans votre quotidien.` : data.pour ? `Déduit de votre poste ${posteLbl(data.pour).toLowerCase()} ce mois-ci.` : prov ? `Payé avec ${fondsLbl(prov)}${prov === 'precaution' ? ` : virez ${eu(m)} de votre livret vers votre compte` : ''}` : tk ? `Payé en partie avec vos titres-restaurant ?` : 'Enregistré', { act: 'undo', id: ref.id, ep: sens === 'epargne' ? m : 0, prov, m, tk });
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
  // Rentrée du montant exact d'avances attendues : c'est leur remboursement.
  const a1 = o.sens === 'entree' && !raison ? avOuvertes().find(a => avReste(a) === o.montant) : null;
  const g = o.sens === 'entree' && !raison && !a1 ? avParQui().find(x => x.qui !== AV_ANON && x.t === o.montant) : null;
  const avQ = a1 ? a1.avance : g ? g.qui : null;
  return { ...o, date, cat: avQ ? 'rembourse' : cat, cat0: avQ ? 'rembourse' : cat, avQ, avIds: a1 ? [a1.id] : null, ok: !raison, raison };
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
  const opts = o => (o.sens === 'entree' ? Object.entries(B.CATS_IN).flatMap(e => e[0] === 'rembourse' ? [e, ['rembourse:sante', { ic: '↩️', label: 'Remboursement santé' }]] : [e]) : Object.entries(B.CATS).filter(([k]) => !B.EPARGNE_CATS.includes(k))).map(([k, c]) => `<option value="${k}" ${k === o.cat ? 'selected' : ''}>${c.ic} ${c.label}</option>`).join('');
  const lbl = [nd && `${nd} dépense${nd > 1 ? 's' : ''}`, ne && `${ne} rentrée${ne > 1 ? 's' : ''}`].filter(Boolean).join(' et ');
  return `<div class="sheet"><header><h3>Vérifiez avant d'ajouter</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>
${L.length ? `<p class="soft small">${L.length} opération${L.length > 1 ? 's' : ''} lue${L.length > 1 ? 's' : ''}. Cochez ce qu'il faut ajouter et corrigez la catégorie si besoin : Pépite retient vos corrections pour la prochaine fois.</p>` : '<p>Aucune opération reconnue. Essayez une capture où la liste des opérations est bien visible, avec les montants.</p>'}
${L.map((o, i) => `<div class="impl${o.ok ? ' on' : ''}"><button class="ppc" data-act="impok" data-i="${i}" aria-pressed="${o.ok}" aria-label="${o.ok ? 'Ne pas ajouter' : 'Ajouter'}">${o.ok ? '✓' : ''}</button><span class="opt"><b>${esc(o.libelle)}</b><small>${dShort(o.date)}${o.sansDate ? ' (date à vérifier)' : ''}${o.avQ && o.cat === 'rembourse' ? ` · rembourse l'avance ${esc(o.avIds ? avTitre(OPS.find(a => a.id === o.avIds[0]) || { avance: o.avQ }) : o.avQ)}` : ''}${o.raison ? ` · ${esc(o.raison)}` : ''}</small><select data-f="imp.${i}.cat" aria-label="Catégorie">${opts(o)}</select></span><span class="opm${o.sens === 'entree' ? ' g' : ''}">${o.sens === 'entree' ? '+' : '−'}${money(o.montant)}</span></div>`).join('')}
<div class="row">${impInput('Une autre capture', 'btn ghost sm')}${ok.length ? `<button class="btn sm" data-act="impgo">Ajouter ${lbl}</button>` : ''}</div></div>`;
}
async function impEnregistre() {
  const L = (sheet?.L || []).filter(o => o.ok); if (!L.length) return;
  const b = writeBatch(db), now = Date.now(), appris = {};
  L.forEach((o, i) => b.set(doc(col('operations')), { sens: o.sens, montant: o.montant, categorie: o.cat.split(':')[0], ...(o.sens === 'entree' && o.cat.includes(':') ? { pour: o.cat.split(':')[1] } : {}), ...(o.avQ && o.cat === 'rembourse' ? { avQui: o.avQ, ...avAppliquer(b, o.avQ, o.montant, o.avIds) } : {}), date: o.date, note: o.libelle.slice(0, 140), provision: null, env: null, auteur: user.uid, creeLe: now + i, via: 'capture' }));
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
    const b = writeBatch0(db), vir = F.reglages.virement || 0;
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
  // Moins d'un euro d'écart : des centimes, pas un plan qui ne tient pas.
  const libre0 = rev - prel - quot - epTot - provT, libre = libre0 < 0 && libre0 > -100 ? 0 : libre0, besoinM = bes ?? (prelEss + quotEss);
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
    reco: (i, d) => i.manque > 0 ? `Objectif : accumuler ${d.moisCoussin} mois de dépenses essentielles, soit ${eu(d.besoin * d.moisCoussin, true)}. Il en manque ${eu(i.manque, true)}. ${i.delai ? `Au rythme actuel (${eu(d.prec, true)} par mois), comptez ${i.delai} mois.` : 'Prévoyez une ligne d\'épargne de précaution dans votre plan.'}` : '' },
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
  const x = d.x.filter(i => i.niv), v = x.filter(i => i.niv === 'vert').length, top = B.priorites(d.x, 1)[0];
  return `<button class="card stepc santec" data-act="diag"><span class="feux">${x.map(i => `<i class="${i.niv}"></i>`).join('')}</span><span><small>${v} indicateur${v > 1 ? 's' : ''} au vert sur ${x.length}</small><b>${top ? `À corriger d'abord : ${prioTxt(top)}` : 'Tout est au vert'}</b></span>${I.chev}</button>`;
}
function diagView() {
  const d = avisData(), x = d.x.filter(i => i.niv), v = x.filter(i => i.niv === 'vert').length, pr = B.priorites(d.x, 3), rouges = x.filter(i => i.niv === 'rouge').length;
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
  const pr = B.priorites(d.x, 3);
  return `<div class="card"><h3>Où vont vos revenus</h3>${pieRevenus(d)}${cmp5030(d)}</div>
${pr.length ? `<div class="card"><h3>Vos priorités</h3>${pr.map((i, n) => `<div class="prio ${i.niv}"><span class="num">${n + 1}</span><div><b>${AV[i.id].t}</b><small>${avTxt('v', i, d)}</small><p>${avTxt('reco', i, d) || AV[i.id][i.niv]}</p></div></div>`).join('')}</div>` : '<div class="card"><p>Rien à corriger : votre budget respecte les repères courants.</p></div>'}
<p class="soft small">Le diagnostic complet, indicateur par indicateur, vous attend dans Mon plan.</p>`;
}

// Ce qui a été repris ce mois-ci sur l'épargne de précaution pour payer une dépense : l'épargne nette du mois en tient compte.
const reprises = m => OPS.filter(o => o.provision === 'precaution' && o.sens === 'sortie' && o.date >= m.start && o.date < m.next);
const repriseTxt = (m, ep) => { const R = reprises(m), t = R.reduce((x, o) => x + o.montant, 0); return t ? `<small>moins ${eu(t, true)} repris sur votre précaution${R.length === 1 ? ` (${R[0].note ? `« ${esc(R[0].note)} »` : (B.CATS[R[0].categorie] || B.CATS.divers).label.toLowerCase()})` : ''} : ${ep - t >= 0 ? `${eu(ep - t, true)} mis de côté net` : `${eu(t - ep, true)} repris net`}</small>` : ''; };
// Le nom d'un poste du quotidien, tel qu'affiché dans le plan.
const posteLbl = cat => VIELBL[cat] || (B.CATS[cat] || B.CATS.divers).label;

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
/* ---------- comparer avec mon compte, au jour le jour ----------
   Ce que le compte courant devrait afficher aujourd'hui d'après le plan : ce qu'il reste au quotidien, plus ce qui doit encore
   sortir ce mois-ci (Pépite l'a déjà retiré), moins les rentrées du mois pas encore arrivées. Un revenu versé à partir du 20
   finance le mois suivant : déjà arrivé, il est sur le compte en plus. Les avances en cours sont sorties du compte. */
const CPT_TOL = c => Math.max(3000, Math.round((c.budget || 0) * 0.02));
// Prélèvements et virements automatiques du mois : par défaut, passés si leur date l'est. reste[id] corrige ce qui doit
// encore partir (passé plus tôt : 0 ; en retard : le montant ; en partie : le reste).
function attenduCompte(reste = {}) {
  const t = today(), m = curMois(), c = calc();
  let p = 0, e = 0, rIn = 0, rNext = 0; const pl = [];
  for (const r of recsDe(m)) {
    if (r.actif === false) continue;
    const auto = r.sens === 'sortie' && (!B.estEpargne(r) || (isAuto(r) && epActif(r, m.start)));
    if (auto) { const D = B.occurrences(r, m.start, m.next); if (D.length) { const plein = D.length * r.montant, def = D.filter(d => d > t).length * r.montant, v = reste[r.id] != null ? Math.max(0, Math.min(plein, reste[r.id])) : def; p += v; pl.push({ id: r.id, l: r.libelle, plein, v, d: D[0], ep: B.estEpargne(r) }); } }
    if (r.sens === 'entree') for (const d of B.occurrences(r, m.start, m.next)) { if (Number(d.slice(8)) >= 20) { if (d <= t) rNext += r.montant; } else if (d > t) rIn += r.montant; }
  }
  for (const r of recsDe(m, lignesEp())) { if (!epActif(r, m.start) || isAuto(r)) continue; for (const d of B.occurrences(r, m.start, m.next)) if (!OPS.some(o => o.recurrenceId === r.id && o.occ === d)) e += r.montant; }
  const av = avOuvertes().reduce((x, o) => x + avReste(o), 0), pv = precAVirer(m).reduce((x, o) => x + o.montant, 0);
  pl.sort((a, b) => a.d.localeCompare(b.d));
  return { att: c.reste + p + e - rIn + rNext - av - pv, reste: c.reste, p, pl, e, rIn, rNext, av, pv, tol: CPT_TOL(c) };
}
const cptReste = () => Object.fromEntries(Object.entries(sheet.ra || {}).map(([id, v]) => [id, parseEuro(v) ?? 0]));
function cptSheet() {
  const A = sheet.res ? { ...attenduCompte(cptReste()), s: sheet.res.s } : null, k = B.debutMois(today()), rp = (F.reports || {})[k] || 0;
  const form = `<p class="soft small">Le solde actuel de votre compte courant, tel que l'affiche votre banque (pas le « solde à venir »).</p><label>Solde aujourd'hui<span class="amt"><input inputmode="decimal" data-f="sheet.m" value="${esc(sheet.m || '')}" placeholder="1 250"><b>€</b></span></label><div class="pills"><button class="pill" data-act="soldeneg" aria-pressed="${!!sheet.neg}">À découvert (solde négatif)</button></div>${sheet.err ? `<p class="err">${sheet.err}</p>` : ''}<button class="btn full" data-act="cptgo">Comparer</button>`;
  if (!A) return simpleSheet('Comparer avec mon compte', `<p class="small">Pépite calcule ce que votre compte devrait afficher aujourd'hui d'après votre plan, et vous dit s'il y a un écart.</p>${form}${rp ? `<p class="soft small">Ce mois-ci, ${eu(rp, true)} d'écart sont déjà retirés de votre quotidien. <button class="link" data-act="cptundo">Annuler ce report</button></p>` : ''}`);
  const sg = x => `${x >= 0 ? '+' : '−'}${eu(Math.abs(x), true)}`, z = A.s - A.att, ok = Math.abs(z) <= A.tol;
  const li = (l, v, small = '') => v ? `<div><dt>${l}${small ? `<small>${small}</small>` : ''}</dt><dd>${sg(v)}</dd></div>` : '';
  const dl = `<dl class="calc"><div><dt>Il vous reste pour le quotidien</dt><dd>${money(A.reste, '', true)}</dd></div>${li('Prélèvements et virements encore à venir', A.p, 'détail ci-dessous')}${li('Épargne à cocher pas encore faite', A.e)}${li('Rentrées du mois pas encore arrivées', -A.rIn)}${li('Revenus déjà arrivés pour le mois prochain', A.rNext)}${li('Avances en attente de remboursement', -A.av)}${li('Pris sur la précaution, pas encore viré du livret', -A.pv)}<div><dt><b>Votre compte devrait afficher</b></dt><dd><b>${money(A.att, '', true)}</b></dd></div><div><dt>Il affiche</dt><dd>${money(A.s, '', true)}</dd></div><div><dt><b>Écart</b></dt><dd><b>${sg(z)}</b></dd></div></dl>`;
  let v;
  if (ok) v = `<p class="small">✓ Ça colle, à ${eu(Math.abs(z), true)} près : votre compte suit votre plan.</p>`;
  else if (z > 0) v = `<p class="small"><b>Votre compte a ${eu(z, true)} de plus que prévu.</b> Le plus souvent : un paiement par carte noté mais pas encore passé, une épargne cochée mais pas encore virée, ou une dépense notée en double. Rien à corriger dans l'urgence.</p>`;
  else {
    const d = -z, prec = epargne();
    v = `<p class="small"><b>Votre compte a ${eu(d, true)} de moins que prévu.</b> Les causes habituelles : une dépense pas notée, un prélèvement plus élevé que dans votre plan, une dépense payée « avec la précaution » sans virement depuis le livret, ou, au démarrage, un retard d'avant votre suivi. Si votre quotidien ne le sait pas, vous dépenserez de l'argent qui n'est plus là.</p>
${prec >= d ? `<button class="opt-c" data-act="cptfix" data-v="precaution"><b>Le combler avec ma précaution</b><small>Virez ${eu(d, true)} de votre livret vers votre compte. Votre quotidien ne bouge pas.</small></button>` : ''}<button class="opt-c" data-act="cptfix" data-v="report"><b>Le retirer de mon quotidien ${deMois(k)}</b><small>${A.reste - d >= 0 ? `Il vous restera ${eu(A.reste - d, true)} jusqu'au ${B.diffDays(k, B.moisSuivant(k))}.` : `Votre quotidien passera à −${eu(d - A.reste, true)} : mieux vaut le combler avec votre précaution.`}</small></button><button class="opt-c" data-act="cptwait"><b>Je cherche d'abord</b><small>Pépite vous le rappellera sur l'accueil.</small></button>`;
  }
  const row = x => `<div class="cptl"><span>${esc(x.l)}${x.ep ? ' (épargne)' : ''}<small>le ${dShort(x.d)} · ${eu(x.plein, true)}${x.v > 0 ? '' : ' · passé'}</small></span>${x.v > 0 ? `<span class="amt"><input inputmode="decimal" data-f="sheet.ra.${x.id}" value="${esc(sheet.ra?.[x.id] ?? inEuro(x.v))}" aria-label="Reste à prélever"><b>€</b></span><button class="btn ghost sm" data-act="cptpas" data-id="${x.id}" data-v="0">Déjà passé</button>` : `<button class="btn ghost sm" data-act="cptpas" data-id="${x.id}" data-v="${x.plein}">Pas encore passé</button>`}</div>`;
  const av = A.pl.filter(x => x.v > 0), ps = A.pl.filter(x => !(x.v > 0));
  const plH = A.pl.length ? `<h4>Prélèvements et virements du mois</h4><p class="soft small">Classés d'après leur date dans votre plan. Un prélèvement en retard, passé plus tôt ou en partie ? Corrigez-le ici, l'écart se recalcule.</p>${av.length ? `<p class="small"><b>À venir</b></p>${av.map(row).join('')}` : ''}${ps.length ? (sheet.vp ? `<p class="small"><b>Déjà passés</b> <button class="link" data-act="cptvp">masquer</button></p>${ps.map(row).join('')}` : `<p class="small"><button class="link" data-act="cptvp">Déjà passés (${ps.length}) : vérifier qu'ils sont bien sortis</button></p>`) : ''}` : '';
  return simpleSheet('Comparer avec mon compte', `${dl}${plH}${v}<p class="soft small">Les paiements par carte des derniers jours peuvent ne pas être encore passés. <button class="link" data-act="cptre">Refaire avec un autre solde</button></p>`);
}
// Sur l'accueil : l'écart trouvé et pas encore réglé, ou une invitation à comparer (au démarrage, puis chaque mois).
function cptCard() {
  const V0 = F.verif, k = B.debutMois(today());
  // Comparaison du jour : recalculée avec les données d'aujourd'hui (une correction du plan se voit tout de suite).
  const V = V0 && V0.d === today() && !V0.regle ? { ...V0, att: attenduCompte(V0.ra || {}).att } : V0;
  if (V && V.d >= k && !V.regle && V.s - V.att < -V.tol) return `<section class="card pcc"><h3>🏦 Votre compte a ${eu(V.att - V.s, true)} de moins que prévu</h3><p class="small">Constaté le ${dShort(V.d)}${dShort(V.d).endsWith('.') ? '' : '.'} Tant que votre quotidien ne le sait pas, vous risquez de dépenser de l'argent qui n'est plus sur le compte.</p><div class="row"><button class="btn sm" data-act="cptvoir">Voir et régler</button></div></section>`;
  if ((V && V.d >= B.addDays(today(), -30)) || ls.get('pb-cpt-later', '') === k) return '';
  return `<section class="card"><h3>🏦 Votre compte colle-t-il à votre plan ?</h3><p class="small">Tapez le solde de votre compte : Pépite vérifie qu'il correspond à ce qu'il vous reste, et vous alerte s'il manque quelque chose. Utile surtout au démarrage.</p><div class="row"><button class="btn sm" data-act="cpt">Comparer</button><button class="btn ghost sm" data-act="cptlater">Plus tard</button></div></section>`;
}
function soldeSheet() {
  return simpleSheet(`Solde au 1er ${nomMois(sheet.d)}`, `<p class="soft">Le solde de votre compte courant ce jour-là, tel que l'affiche votre banque.</p><label>Solde<span class="amt"><input inputmode="decimal" data-f="sheet.m" value="${esc(sheet.m || '')}" placeholder="1 250"><b>€</b></span></label><div class="pills"><button class="pill" data-act="soldeneg" aria-pressed="${!!sheet.neg}">À découvert (solde négatif)</button></div>${sheet.err ? `<p class="err">${sheet.err}</p>` : ''}`,
    '<div class="row"><button class="btn sm" data-act="soldesave">Enregistrer</button></div>');
}
function pointCard() {
  const m = moisComplets(1)[0]; if (!m) return '';
  const P = points()[m.start] || {}; if (P.fait) return '';
  const b = bilanMois(m), e = epBilan(m), prevu = b.budget + b.entrees, dep = b.depenses + b.epExtra;
  const lst = ajusts();
  return `<section class="card recal point"><div class="say">${MASCOT(b.reste >= 0 ? 'fiere' : 'etonnee', 'hm', b.reste >= 0 ? 'wave' : 'mouth')}<p><b>Le point ${deMois(m.start)}</b><br>${b.reste >= 0 ? `Vous êtes resté dans votre plan : ${eu(b.reste, true)} non dépensés.` : `Vous avez dépassé votre quotidien de ${eu(-b.reste, true)}.`}</p></div>
<dl class="calc"><div><dt>Quotidien prévu</dt><dd>${money(prevu, '', true)}</dd></div><div><dt>Noté dans l'appli</dt><dd>${money(dep, '', true)}</dd></div><div><dt>Épargne et placements${repriseTxt(m, e.fait)}</dt><dd>${e.prevu ? `${eu(e.fait, true)} sur ${eu(e.prevu, true)}` : 'rien de prévu'}</dd></div></dl>
${b.reste > 0 && !P.bonus ? `<p class="soft small">Ces ${eu(b.reste, true)} sont peut-être encore sur votre compte. Si vous les mettez de côté, dites-le : votre épargne grossit d'autant.</p><div class="row"><button class="btn ghost sm" data-act="ptbonus" data-m="${m.start}" data-v="${b.reste}">J'ai mis ${eu(b.reste, true)} de côté</button></div>` : ''}
${verifHTML(m, b, e)}<p><b>Votre compte courant est-il dans le vert ?</b></p><div class="pills">${[[true, 'Oui'], [false, 'Non']].map(([v, l]) => `<button class="pill" data-act="ptvert" data-m="${m.start}" data-v="${v ? 1 : 0}" aria-pressed="${P.vert === v}">${l}</button>`).join('')}</div>
${P.vert === false ? '<p class="soft small">Ça arrive. Regardez dans l\'historique ce qui n\'a pas été noté, et revoyez les budgets ci-dessous : c\'est souvent un poste sous-estimé.</p>' : ''}
${saisonHTML(m)}${baissesHTML()}${lst.length ? `<h4>Vos budgets à revoir</h4><p class="soft small">Pour chaque poste, Pépite propose la moyenne de vos ${lst[0].n > 1 ? `${lst[0].n} derniers mois` : 'dépenses du mois'}. Gardez votre budget pour faire mieux, ou calez-le sur la réalité. Un dépassement qui ne se reproduira pas (une hospitalisation, une grosse réparation) ? « Exceptionnel ce mois-ci » : le budget ne bouge pas, et ce mois ne comptera pas dans les moyennes de ce poste.</p>${lst.map(a => { const c = B.CATS[a.k] || B.CATS.divers, cal = ptSel[a.k] === 'caler'; if (a.saison) { const pm = Math.ceil(a.surplus / 12 / 100) * 100, nomP = B.PROV_SAISON[a.ms] || 'Saison'; return `<div class="ajl"><p><b>${c.ic} ${VIELBL[a.k] || c.label}</b><small>${eu(Math.max(0, a.dep), true)} dépensés pour ${eu(a.bud, true)} prévus</small></p><p class="small">C'est de saison (${B.NOM_SAISON[a.ms] || 'la saison'}) : votre budget habituel tient, inutile de le relever toute l'année. L'an prochain, une provision « ${nomP} » de ${eu(pm, true)} par mois couvrira ces ${eu(a.surplus, true)}.</p>${lignesProv().some(r => r.libelle === nomP) ? '' : `<div class="row"><button class="btn ghost sm" data-act="recnew" data-v="epargne" data-c="provision" data-l="${esc(nomP)}" data-m="${inEuro(pm)}">Créer la provision « ${esc(nomP)} »</button></div>`}</div>`; }
  return `<div class="ajl"><p><b>${c.ic} ${VIELBL[a.k] || c.label}</b><small>${eu(Math.max(0, a.dep), true)} dépensés pour ${a.bud ? `${eu(a.bud, true)} prévus` : 'aucun budget prévu'}${a.n > 1 ? ` · moyenne ${eu(a.moy, true)} sur ${a.n} mois${a.moy !== a.dep ? ', hors effet de saison' : ''}` : ''}</small></p><div class="pills"><button class="pill" data-act="ptsel" data-k="${a.k}" data-v="garder" aria-pressed="${!cal && ptSel[a.k] !== 'exc'}">${a.bud ? `Garder ${eu(a.bud, true)}` : 'Pas de budget'}</button><button class="pill" data-act="ptsel" data-k="${a.k}" data-v="caler" aria-pressed="${cal}">Passer à ${eu(a.prop, true)}</button>${a.dep > a.bud ? `<button class="pill" data-act="ptsel" data-k="${a.k}" data-v="exc" aria-pressed="${ptSel[a.k] === 'exc'}">Exceptionnel ce mois-ci</button>` : ''}</div></div>`; }).join('')}${ptEffet(lst)}` : ''}
<div class="row"><button class="btn gr full" data-act="ptfin" data-m="${m.start}">Terminer le point</button></div></section>`;
}

// Une saison chargée dans les 1 à 3 mois qui viennent (fêtes, été, rentrée) : on l'annonce au point du mois, avec la
// provision qui l'absorberait d'ici là. Rien si une provision du même nom existe déjà.
function saisonHTML(m) {
  const bc = F.reglages.budgetsCat || {};
  for (let i = 1, k = B.moisSuivant(m.start); i <= 3; i++, k = B.moisSuivant(k)) {
    const P = VIECATS.filter(c => bc[c] > 0 && coefMois(c, k) >= 1.2).map(c => ({ c, extra: Math.round(bc[c] * (coefMois(c, k) - 1)) })).filter(x => x.extra >= 2000);
    if (!P.length) continue;
    const ms = B.moisNum(k), nomP = B.PROV_SAISON[ms] || 'Saison';
    if (lignesProv().some(r => r.libelle === nomP)) return '';
    const extra = P.reduce((x, p) => x + p.extra, 0), avant = i - 1, pm = Math.ceil(extra / Math.max(1, avant) / 1000) * 1000;
    return `<h4>À venir : ${B.NOM_SAISON[ms] || 'une saison chargée'}</h4><p class="small">En ${nomMois(k)}, ${et(P.map(p => posteLbl(p.c).toLowerCase()))} montent d'habitude : environ ${eu(extra, true)} de plus qu'un mois ordinaire.${avant ? ` Une provision « ${nomP} » de ${eu(pm, true)} par mois d'ici là l'absorberait sans toucher à votre quotidien.` : ' Payez ce surplus avec votre épargne de précaution ou acceptez un mois plus serré.'}</p>${avant ? `<div class="row"><button class="btn ghost sm" data-act="recnew" data-v="epargne" data-c="provision" data-l="${esc(nomP)}" data-m="${inEuro(pm)}">Créer la provision « ${esc(nomP)} »</button></div>` : ''}<p class="soft small">${moisComplets(13).length >= 12 ? 'D\'après vos dépenses de l\'an dernier.' : 'Repère de départ : il sera remplacé par vos propres dépenses dès que l\'appli aura un an d\'historique.'}</p>`;
  }
  return '';
}
// Point du mois : budgets calés poste par poste (par défaut on garde), et ce que ça change pour l'objectif d'épargne.
let ptSel = {};
const ptChoisis = lst => lst.filter(a => !a.saison && ptSel[a.k] === 'caler');
const ptExc = lst => lst.filter(a => !a.saison && ptSel[a.k] === 'exc');
function ptEffet(lst) {
  const ch = ptChoisis(lst); if (!ch.length) return '';
  const d = ch.reduce((x, a) => x + a.prop - a.bud, 0), c = objCalc(), manque = c ? Math.max(0, c.O - (c.capacite - d)) : 0;
  return `<p class="small"><b>Avec ces choix :</b> ${d >= 0 ? `${eu(d, true)} de plus par mois pour le quotidien` : `${eu(-d, true)} de moins par mois pour le quotidien`}. ${!c ? '' : manque ? `<span class="warn">Pour votre objectif d'épargne, il manquera ${eu(manque, true)} par mois : « Y arriver » vous aidera à le retrouver.</span>` : 'Votre objectif d\'épargne tient toujours.'}</p>`;
}
// Budgets baissés dans « Y arriver » : au point du mois, on les garde bas ou on revient au budget habituel.
const baisses = () => { const bc = F.reglages.budgetsCat || {}, b0 = F.reglages.base0 || {}; return Object.keys(b0).filter(k => (bc[k] || 0) < b0[k]).map(k => ({ k, v: bc[k] || 0, hab: b0[k] })); };
const serre = () => baisses().reduce((t, x) => t + x.hab - x.v, 0);
// Bandeau « serrage en cours », partout où le quotidien s'affiche.
const serreLigne = (act = 'quot') => { const s = serre(); return s ? `<button class="serre" data-act="${act}">✂️ <span>Budgets serrés : <b>${eu(s, true)} de moins par mois</b> que d'habitude. Voir</span></button>` : ''; };
// Quand des budgets changent : un budget qui baisse garde la mémoire de son montant habituel ; remonté au moins à ce montant, il redevient normal.
function majHabituels(nv) {
  const bc = F.reglages.budgetsCat || {}, b0 = F.reglages.base0 || {}, up = {};
  for (const k of VIECATS) {
    const avant = bc[k] || 0, apres = nv[k] || 0;
    if (apres < avant && !b0[k]) up[`reglages.base0.${k}`] = avant;
    else if (b0[k] && apres >= b0[k]) up[`reglages.base0.${k}`] = deleteField();
  }
  if (VIECATS.some(k => (nv[k] || 0) < (bc[k] || 0)) && !F.reglages.baisseD) up['reglages.baisseD'] = today();
  return up;
}
// Budgets serrés : le total expliqué (somme des baisses face aux budgets habituels) et à quoi il sert pour l'objectif.
function baissesHTML() {
  const L = baisses(); if (!L.length) return '';
  const tot = serre(), c = objCalc(), sans = c ? Math.max(0, c.O - (c.capacite - tot)) : 0, avec = c ? c.ecart : 0;
  const pourquoi = !c ? '' : sans && !avec ? `Sans ces baisses, il manquerait ${eu(sans, true)} par mois pour mettre de côté vos ${eu(c.O, true)} : ce sont elles qui bouclent votre objectif.` : sans ? `Sans ces baisses, il manquerait ${eu(sans, true)} par mois pour votre objectif d'épargne ; avec, il en manque encore ${eu(avec, true)}.` : `Votre objectif d'épargne tiendrait même sans ces baisses : ces ${eu(tot, true)} vous laissent de la marge.`;
  // Le calcul d'origine : avec les budgets habituels, combien manquait-il pour l'objectif ?
  const calcul = c ? (() => { const rev = B.revenusMensuels(RECS), prel = prelMois(), hab = c.quot + tot, man = c.O - (rev - prel - hab), lg = (l, v, b) => `<div><dt>${b ? `<b>${l}</b>` : l}</dt><dd>${b ? `<b>${v}</b>` : v}</dd></div>`, X = blocMois(moisDe(today())), cm = Ls => Ls && Ls.choix !== 'serrer' && Ls.montant;
    return `<p class="small"><b>D'où vient ce montant ?</b> Le calcul de votre plan, avec vos budgets d'avant :</p><dl class="calc">${lg('Ce qui rentre', `+${eu(rev, true)}`)}${lg(`Ce qui part tout seul${X.moy ? `<small>un mois moyen, dont ${eu(X.moy, true)} pour vos charges trimestrielles ou annuelles, comptées au prorata</small>` : ''}`, `−${eu(prel, true)}`)}${lg('Votre quotidien habituel', `−${eu(hab, true)}`)}${lg('Ce que vous voulez mettre de côté', `−${eu(c.O, true)}`)}${lg(man > 0 ? 'Il manquait chaque mois' : 'Il restait chaque mois', eu(Math.abs(man), true), true)}</dl><p class="small">${man > 0 ? `Pour y arriver, vous avez serré vos budgets de ${eu(tot, true)}${tot >= man ? `${tot > man ? `, soit ${eu(tot - man, true)} de marge` : ''} : objectif bouclé.` : ` : il manque encore ${eu(man - tot, true)} par mois.`}` : `Votre objectif tenait déjà : ces ${eu(tot, true)} de baisses vous laissent de la marge.`}</p>${X.tombe.length && X.total > X.moy ? `<p class="small"><b>Ce mois-ci, c'est en plus.</b> ${et(X.tombe.map(t => `« ${esc(t.r.libelle)} »`))} ${X.tombe.length > 1 ? 'tombent' : 'tombe'} (${eu(X.total, true)}), soit ${eu(X.total - X.moy, true)} de plus qu'un mois moyen. Ce n'est pas dans ces ${eu(tot, true)} : c'est le « Mois chargé », ${cm(lissages()[B.debutMois(today())]) ? 'lissé avec votre épargne' : `pris sur votre quotidien de ${nomMois(B.debutMois(today()))} seulement`}.</p>` : ''}`; })() : '';
  return `${calcul}<h4>Vos budgets serrés : ${eu(tot, true)} de moins par mois</h4><p class="small">C'est l'écart entre vos budgets habituels, ceux d'avant vos baisses, et vos budgets actuels, poste par poste :</p>${L.map(x => { const C = B.CATS[x.k] || B.CATS.divers; return `<div class="ppl"><span class="cic">${C.ic}</span><span><b>${posteLbl(x.k)} <span class="soft">−${eu(x.hab - x.v, true)}</span></b><small>${eu(x.v, true)} au lieu de ${eu(x.hab, true)} habituellement</small></span><button class="btn ghost sm" data-act="bhab" data-k="${x.k}">Remettre ${eu(x.hab, true)}</button></div>`; }).join('')}${L.length > 1 ? `<p class="small">${L.map(x => eu(x.hab - x.v, true)).join(' + ')} = <b>${eu(tot, true)}</b>.</p>` : ''}${c ? '' : `<p class="small">${pourquoi}</p>`}<p class="soft small">Gardez-les bas, ou revenez au budget habituel d'un poste : l'appli vous dira ce que ça change pour votre objectif.</p>`;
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
// Saisons : propre historique dès qu'un même mois existe l'an passé, repère de départ sinon.
const coefMois = (k, start) => B.coefSaison(OPS.filter(B.estNotee), k, start, moisComplets(13));
// Un poste déclaré exceptionnel au point d'un mois (hospitalisation, grosse réparation) ne fausse plus ses moyennes.
const estExc = (k, m) => ((points()[m] || {}).exc || []).includes(k);
const ajusts = () => B.ajustements(OPS.filter(B.estNotee), F.reglages.budgetsCat || {}, moisComplets(3), VIECATS, coefMois, estExc);


/* ---------- visite guidée ---------- */
const GUIDE = [
  { e: 'clin-doeil', p: 'point', t: 'Ce que Pépite va faire pour vous', b: `<ol class="steps"><li><b>Vous dire chaque jour où vous en êtes</b> : ce qui vous reste pour le mois, et si vous allez trop vite.</li><li><b>Mettre de côté d'abord</b> : vous décidez ce que vous mettez de côté, l'appli vous dit si c'est tenable et où trouver ce qui manque.</li><li><b>Voir venir les mois chargés</b> : charges trimestrielles, dépenses prévues, rien ne vous prend par surprise.</li></ol><p class="soft small">Sans connexion à votre banque : vous gardez la main sur tout.</p>` },
  { e: 'contente', p: 'rest', t: '1. Votre plan, une fois', b: `<p>Dans <b>Mon plan</b>, de haut en bas :</p><div class="formula">ce qui rentre<br><span>−</span> ce qui part tout seul (vos charges)<br><span>−</span> vos dépenses certaines à venir, lissées<br><span>−</span> votre quotidien<br><span>=</span> ce que vous pouvez vraiment mettre de côté</div><p>Vous décidez ensuite ce que vous mettez de côté chaque mois : <b>🎯 des provisions</b> pour vos projets (vacances, voiture…), <b>💰 votre épargne</b> (la précaution pour les imprévus, celle des enfants), <b>📈 vos placements</b> pour le long terme. C'est votre objectif. S'il dépasse ce qui reste, <b>« Y arriver »</b> vous montre où baisser, poste par poste.</p><p class="soft small">Un virement automatique vers un livret part tout seul, mais l'argent reste à vous : ce n'est pas une charge, Pépite le range dans ce que vous mettez de côté.</p>` },
  { e: 'fiere', p: 'wave', t: '2. Chaque jour, dix secondes', b: `<p>Vous notez ce que vous payez vous-même avec le bouton <b>+</b>. Les prélèvements, eux, ne se notent pas : ils sont déjà dans le plan.</p><p>En retour, l'accueil vous dit <b>ce qui vous reste</b> jusqu'à la fin du mois. La barre montre ce que vous avez dépensé, le trait où vous en êtes du mois : <b>restez derrière le trait</b>. Le visage de Pépite suit cet écart, rien d'autre.</p><p class="soft small">Une avance pour quelqu'un, un remboursement de la mutuelle ? Le bouton + les gère aussi, sans fausser votre mois.</p>` },
  { e: 'etonnee', p: 'mouth', t: '3. Les charges qui ne tombent pas tous les mois', b: `<p>Une charge trimestrielle de 900 € ? Mettez-en <b>300 € de côté chaque mois</b> sur un livret réservé : c'est votre provision pour charges, à faire avant toute épargne.</p><div class="formula">chaque mois : 300 € vers la provision<br><span>+</span> le mois de la charge : payée par la provision<br><span>=</span> un quotidien identique toute l'année</div><p>Le mois où elle tombe, l'accueil vous la montre : validez-la quand elle passe. Déjà notée dans vos dépenses ? Dites-le, elle ne comptera pas deux fois.</p><p class="soft small">Ces charges ne vont jamais dans ce qui part tout seul : elles se rangent dans votre provision pour charges, dans Mon plan.</p>` },
  { e: 'clin-doeil', p: 'point', t: '4. Votre compte, toujours aligné', b: `<p>De temps en temps, dans Réglages, <b>« Comparer avec mon compte »</b> : vous tapez votre solde, Pépite vous dit s'il colle avec votre plan, et vous aide à régler l'écart.</p><p>Un montant change (loyer, impôts, assurance) ? Modifiez la ligne : Pépite vous demande s'il compte <b>dès ce mois-ci ou à partir du mois prochain</b>. Le mois en cours reste juste.</p>` },
  { e: 'fiere', p: 'wave', t: '5. Le 1er, le point du mois', b: `<p>En deux minutes, l'appli compare ce que vous avez dépensé à votre plan.</p><ol class="steps"><li><b>De l'argent non dépensé ?</b> Il part sur votre épargne en un geste.</li><li><b>Vos budgets s'affinent.</b> Pour chaque poste qui s'écarte du plan, l'appli propose la moyenne de vos trois derniers mois. Vous gardez, ou vous calez : poste par poste, c'est vous qui choisissez.</li><li><b>Votre santé financière</b> se met à jour : les feux passent au vert, un à un.</li></ol>` },
  { e: 'contente', p: 'rest', t: 'Au bout d\'un an', b: `<div class="formula">150 € trouvés dans votre quotidien<br><span>×</span> 12 mois<br><span>=</span> 1 800 € de plus mis de côté</div><p>Votre épargne de précaution se remplit, vos provisions paient ce qui était prévu, et vous savez exactement où va votre argent. <b>Mes progrès</b> vous montre l'escalier et vos pépites en chemin.</p><p class="soft small">À deux ? Dans Réglages, « Foyer commun » : chacun son compte, un plan partagé, et un espace perso que l'autre ne voit pas.</p>` }
];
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
  // Toute action qui a changé le budget peut s'annuler depuis son message, et se retrouve sous ce nom dans « Mes dernières actions ».
  if (jAct && !jAct.u && J.compte(jAct.c)) { if (!jAct.l) { jAct.l = msg; jAct.sale = true; } if (!undo?.tk) undo = { j: jAct.id }; }
  toast = { msg, small, undo }; clearTimeout(toastT);
  toastT = setTimeout(() => { toast = null; render(); }, undo?.tk ? 9000 : undo ? 5000 : 2600);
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
const catLbl = o => o.avQui ? { label: 'Avance remboursée', ic: '↪️' } : B.estRemb(o) ? { label: `Remboursement ${B.CATS[o.pour].label.toLowerCase()}`, ic: '↩️' } : o.categorie === 'ajustement' ? B.CAT_AJUST : o.sens === 'epargne' ? B.CAT_EPARGNE : o.sens === 'entree' ? (B.CATS_IN[o.categorie] || B.CATS_IN.autre) : (B.CATS[o.categorie] || B.CATS.divers);
function opRow(o) {
  const c = catLbl(o), sign = o.sens === 'entree' ? '+' : '−';
  return `<button class="op" data-act="editop" data-id="${o.id}"><span class="cic">${c.ic}</span><span class="opt"><b>${esc(o.note && o.recurrenceId ? o.note : c.label)}</b><small>${o.note && !o.recurrenceId ? esc(o.note) : dShort(o.date)}${o.via === 'auto' ? ' · automatique' : o.recurrenceId ? ' · régulier' : ''}${enCommun() && o.auteur ? ` · ${esc(nomDe(o.auteur))}` : ''}${o.avance ? ` · avance ${esc(o.avance)}${o.perdu ? ', non remboursée' : (o.rendu || 0) >= o.montant ? ', remboursée' : o.rendu ? `, ${eu(avReste(o), true)} à récupérer` : ', à récupérer'}` : ''}${o.provision ? ` · payé avec ${o.provision === 'precaution' ? 'l\'épargne de précaution' : esc(RECS.find(r => r.id === o.provision)?.libelle || 'une provision')}` : ''}</small></span><span class="opm ${o.sens === 'entree' ? 'g' : ''}">${sign}${money(o.montant)}</span></button>`;
}

function rythme(c) {
  const jm = B.diffDays(c.start, c.next), ecoule = jm - c.jours + 1, prevu = c.budget + c.entrees, dep = c.depenses + c.epExtra;
  const attendu = Math.round(prevu * ecoule / jm);
  return { jm, ecoule, prevu, dep, attendu, ecart: dep - attendu, pct: prevu > 0 ? Math.min(100, Math.round(dep / prevu * 100)) : 100, temps: Math.round(ecoule / jm * 100) };
}
const AVC = { plan: 'Plan', decouvert: 'Découvert', endettement: 'Crédits', coussin: 'Précaution', ordre: 'Étapes', epargne: 'Épargne', logement: 'Logement', essentiels: 'Essentiels', plaisir: 'Plaisir', crypto: 'Crypto', diversif: 'Répartition' };
function santeJour(c, ry) {
  const d = avisData(), x = d.x.filter(i => i.niv);
  // Même compte que le diagnostic : le rythme du mois, lui, se lit sur la barre juste en dessous.
  const tous = x, v = tous.filter(i => i.niv === 'vert').length;
  return `<button class="sfmini" data-act="diag" aria-label="Voir mon diagnostic"><span class="dots">${tous.map(i => `<i class="${i.niv}"></i>`).join('')}</span><span>${v} au vert sur ${tous.length}</span>${I.chev}</button>`;
}
let heroAct = '', heroCourt = ''; // la décision à prendre, et la cause en deux mots pour la carte de l'accueil
// Pourquoi on est en avance sur le prévu : on part des dépenses réellement notées ce mois-ci, jamais d'une supposition.
function avanceCause(c, ry) {
  const bc = F.reglages.budgetsCat || {}, dep = OPS.filter(o => o.sens === 'sortie' && B.estNotee(o) && o.date >= c.start && o.date < c.next && o.date >= debutSuivi());
  if (!dep.length) return '';
  const nom = o => o.note ? `« ${esc(o.note)} »` : `${(B.CATS[o.categorie] || B.CATS.divers).label.toLowerCase()}`;
  // 0. Des charges trimestrielles payées sur le quotidien, faute de provision remplie : ce n'est pas un dérapage, on le dit.
  const chq = dep.filter(o => o.chg && !o.quot && o.via !== 'echeance'), C = chq.reduce((t, o) => t + o.montant, 0);
  if (chq.length && C >= ry.ecart * 0.5) {
    const pre = (F.epargne || 0) >= C, pl = chq.length > 1;
    const ids = chq.map(o => o.id).join(',');
    heroCourt = 'vos charges trimestrielles';
    heroAct = `<div class="row">${pre ? `<button class="btn sm" data-act="precop" data-id="${ids}">${pl ? 'Les prendre' : 'La prendre'} sur ma précaution</button>` : ''}<button class="btn ghost sm" data-act="chqquot" data-id="${ids}">Non, je ${pl ? 'les' : 'la'} garde sur mon quotidien</button></div>`;
    return `Ce n'est pas un dérapage : ${et(chq.map(o => `${nom(o)} (${eu(o.montant, true)})`))}, ${pl ? 'des charges trimestrielles payées' : 'une charge trimestrielle payée'} avant que votre provision pour charges soit remplie. ${pre ? `Vous pouvez ${pl ? 'les' : 'la'} prendre sur votre épargne de précaution (il faudra virer ${eu(C, true)} de votre livret vers votre compte) : votre quotidien retrouve ces ${eu(C, true)}. Ou ${pl ? 'les' : 'la'} garder sur votre quotidien, comme vous l'avez fait jusqu'ici.` : 'Elle pèse sur votre quotidien ce mois-ci seulement : une fois la provision remplie, plus aucun mois ne sera chargé.'}`;
  }
  // 1. Une dépense hors de vos budgets du quotidien (administratif, imprévu, poste à zéro) : c'est elle, on le dit.
  const hors = dep.filter(o => !(bc[o.categorie] > 0) && !o.quot).sort((x, y) => y.montant - x.montant), H = hors.reduce((t, o) => t + o.montant, 0);
  if (H >= ry.ecart * 0.5) {
    const o = hors[0], pre = (F.epargne || 0) >= o.montant;
    heroCourt = o.note && o.note.length <= 22 ? nom(o) : (B.CATS[o.categorie] || B.CATS.divers).label.toLowerCase();
    heroAct = `<div class="row">${pre ? `<button class="btn sm" data-act="precop" data-id="${o.id}">La prendre sur ma précaution</button>` : ''}<button class="btn ghost sm" data-act="horsquot" data-id="${o.id}">Non, c'est du quotidien</button></div>`;
    return `${hors.length > 1 ? `Surtout des dépenses hors budget (${eu(H, true)}), dont ${nom(o)}` : `C'est votre dépense non prévue ${nom(o)}`} : ${eu(o.montant, true)}. ${pre ? `Exceptionnelle ? Vous pouvez la prendre sur votre épargne de précaution (il faudra virer ${eu(o.montant, true)} de votre livret vers votre compte) : votre quotidien ne la portera plus.` : 'Vos autres postes devront la compenser d\'ici la fin du mois.'}`;
  }
  // 2. Sinon, le poste qui va le plus vite par rapport à son budget.
  const k = ry.ecoule / ry.jm, par = {};
  for (const o of OPS) if (B.estRemb(o) && B.estNotee(o) && o.date >= c.start && o.date < c.next) par[o.pour] = (par[o.pour] || 0) - o.montant;
  for (const o of dep) par[o.categorie] = (par[o.categorie] || 0) + o.montant;
  const top = Object.entries(par).filter(([cat]) => bc[cat] > 0).map(([cat, v]) => ({ cat, v, av: v - bc[cat] * k })).sort((x, y) => y.av - x.av)[0];
  if (!top || top.av <= 0) return '';
  heroCourt = posteLbl(top.cat).toLowerCase();
  const cs = coefMois(top.cat, c.start), sai = cs >= 1.2 ? ` C'est de saison (${B.NOM_SAISON[B.moisNum(c.start)] || 'la saison'}) : d'habitude, ce poste monte ce mois-ci.` : '';
  // Un poste vital (santé, enfants) ne se rogne pas : on indique plutôt où compenser, parmi les postes plaisir qui ont encore de la marge.
  const marge = Object.keys(bc).filter(k => envDe(k) === 'plaisir' && bc[k] - (par[k] || 0) > 0).map(k => ({ k, r: bc[k] - (par[k] || 0) })).sort((x, y) => y.r - x.r)[0];
  const comp = marge ? ` Si besoin, compensez plutôt sur ${posteLbl(marge.k).toLowerCase()} (encore ${eu(marge.r, true)}).` : '';
  return `Surtout ${posteLbl(top.cat).toLowerCase()} : ${eu(top.v, true)} sur ${eu(bc[top.cat], true)} pour le mois.${sai || conseilPoste(top.cat, c, comp)}`;
}
// Un conseil qui colle au poste : ce qu'on peut faire concrètement, ou rien si le poste ne se discute pas.
function conseilPoste(cat, c, comp) {
  const suiv = nomMois(B.moisSuivant(c.start));
  const T = {
    sante: ` Vos soins passent avant : notez les remboursements quand ils arrivent, ce poste redescendra.${comp}`,
    enfants: ` Les besoins des enfants ne se reportent pas toujours. Si c'est un achat ponctuel (vêtements, activité, matériel), c'est normal.${comp}`,
    courses: ` Si c'était un gros plein, il vous couvre pour plusieurs jours : cuisinez ce qui est déjà dans les placards avant de racheter.`,
    midi: ` Un repas apporté de temps en temps suffit souvent à le recaler, et vos titres-restaurant aussi s'il vous en reste.`,
    transport: ` Un plein fait tôt tient souvent jusqu'à la fin du mois. Sinon, regroupez vos trajets.${comp}`,
    sorties: ` Un ou deux repas à la maison d'ici la fin du mois suffisent souvent à revenir dans le rythme.`,
    loisirs: ` Les sorties gratuites (balade, médiathèque, jeux à la maison) peuvent prendre le relais d'ici la fin du mois.`,
    shopping: ` Ce qui n'est pas urgent peut attendre ${suiv} : notez-le, et achetez-le alors si l'envie est toujours là.`,
    beaute: ` Un rendez-vous peut souvent glisser de quelques jours, sur ${suiv}.`,
    cadeaux: ` Fixez un montant par cadeau avant d'acheter les suivants.`,
    divers: ` Regardez ce qui est rangé dans Divers : une partie appartient peut-être à un autre poste.`
  };
  return T[cat] || ` Levez le pied sur ce poste d'ici la fin du mois.${comp}`;
}
// Le visage de Pépite ne dit qu'une chose : où en sont les dépenses par rapport au trait. Le texte, lui, peut parler
// d'autre chose (série, priorité, bienvenue). Seule exception : rien de noté depuis 3 jours, le trait ne veut alors rien dire.
// Douze paliers, du plus serein au plus inquiet. L'écart se lit en part du budget du mois : quelques pourcents au-dessus
// du trait ne sont pas un drame, le visage reste calme.
const HUMEURS = [
  [-0.20, 'cest-pepite', 'flag'], [-0.12, 'ravie', 'wave'], [-0.05, 'fiere', 'rest'], [-0.01, 'contente', 'wave'],
  [0.03, 'clin-doeil', 'rest'], [0.06, 'attentive', 'rest'], [0.10, 'pensive', 'chin'], [0.16, 'genee', 'rest'],
  [0.25, 'inquiete', 'rest'], [Infinity, 'etonnee', 'mouth']
];
function humeur(part, neg) {
  if (neg > 0) return neg > 0.1 ? { e: 'sonnee', p: 'rest' } : { e: 'peur', p: 'bite' };
  const [, e, p] = HUMEURS.find(h => part <= h[0]);
  return { e, p };
}
function visage(c) {
  const ry = rythme(c), b = ry.prevu > 0 ? ry.prevu : 1, h = humeur(ry.prevu > 0 ? ry.ecart / b : 0, c.reste < 0 ? Math.max(0.001, -c.reste / b) : 0);
  // Le coucou une fois par jour seulement.
  return h.e === 'contente' && ls.get('pb-wave', '') === today() ? { ...h, p: 'rest' } : h;
}
// Une avance sort du quotidien (on la récupérera), mais pas du compte : tant qu'elle n'est pas rendue, le compte a ce
// montant en moins. On dit ce qu'on peut dépenser sans aller plus bas que prévu sur le compte.
function avCompte(c) {
  const av = avOuvertes().reduce((x, o) => x + avReste(o), 0); if (!av || c.reste <= 0) return '';
  const sur = c.reste - av;
  return `<p class="small avc">↪️ ${eu(av, true)} avancés, pas encore rendus : votre compte les a en moins. ${sur > 0 ? `En attendant, dépensez au plus <b>${eu(sur, true)}</b> pour ne pas puiser dans l'argent qu'on vous doit.` : `<b>Votre reste ne couvre pas cette avance</b> : jusqu'au remboursement, chaque dépense creuse votre compte.`}</p>`;
}
// L'accueil tient en une phrase : où j'en suis. Le pourquoi et le quoi faire sont dans la fiche, à un toucher.
function heroTitre(c, st, ry) {
  if (c.budget + c.entrees <= 0) return 'Votre plan ne laisse rien pour le quotidien';
  if (c.reste < 0) return `${eu(-c.reste, true)} de trop ce mois-ci`;
  if (st.e === 'endormie') return st.txt.split('.')[0];
  if (ry.prevu > 0 && ry.ecart > Math.max(2000, ry.prevu * 0.03)) return `${ry.ecart <= ry.prevu * 0.06 ? `Juste au-dessus du trait, de ${eu(ry.ecart, true)}` : `${eu(ry.ecart, true)} dépensés en plus du prévu`}${heroCourt ? `, surtout ${heroCourt}` : ''}`;
  return ry.ecart < -ry.prevu * 0.05 ? `Bien parti : ${eu(-ry.ecart, true)} de marge à ce jour` : 'Pile dans le rythme';
}
function moisSheet() {
  const c = calc(), st = heroState(c), ry = rythme(c), hb = ry.prevu - VIECATS.reduce((x, k) => x + ((F.reglages.budgetsCat || {})[k] || 0), 0);
  return simpleSheet(`Où j'en suis en ${nomMois(c.start)}`, `<p>${st.txt}</p>${heroAct}${st.btn ? `<div class="row"><button class="btn sm" data-act="go" data-v="${st.btn}">Voir mon plan</button></div>` : ''}${avCompte(c)}${chargesNote(c).map(t => `<p class="small">${t}</p>`).join('')}
<h4>Le calcul</h4>
<dl class="calc"><div><dt>Ce qui rentre</dt><dd class="g">+${money(c.rev, '', true)}</dd></div><div><dt>Ce qui part tout seul${chargesDetail(c)}${reportDe(c) ? `<small>dont ${eu(reportDe(c), true)} d'écart avec votre compte</small>` : ''}</dt><dd>−${money(c.prel, '', true)}</dd></div><div><dt>Ce que vous mettez de côté${repriseTxt(c, c.epargne)}</dt><dd>−${money(c.epargne, '', true)}</dd></div>${c.part < 1 ? `<div><dt>Pour le quotidien, depuis votre inscription<small>${cap(nomMois(c.start))} entamé : ${Math.round(c.part * B.diffDays(c.start, c.next))} jours sur ${B.diffDays(c.start, c.next)}, soit ${eu(c.plein, true)} × ${Math.round(c.part * B.diffDays(c.start, c.next))}/${B.diffDays(c.start, c.next)}</small></dt><dd>${money(c.budget, '', true)}</dd></div>` : `<div><dt><b>Pour le quotidien</b></dt><dd><b>${money(c.budget, '', true)}</b></dd></div>`}${c.entrees ? `<div><dt>Rentrées exceptionnelles</dt><dd class="g">+${money(c.entrees, '', true)}</dd></div>` : ''}<div><dt>${c.part < 1 ? 'Noté depuis votre inscription' : 'Noté depuis le 1er'}</dt><dd>−${money(c.depenses + c.epExtra, '', true)}</dd></div><div><dt><b>Il reste</b><small>jusqu'à la fin du mois, ${c.jours} jour${c.jours > 1 ? 's' : ''}</small></dt><dd><b>${money(c.reste, '', true)}</b></dd></div></dl><p class="soft small">Les prélèvements ne se notent pas : ils sont déjà dans votre plan. Notez tout le reste avec le bouton +. <button class="link" data-act="cpt">Comparer avec mon compte</button></p>
${hb > 0 ? `<p class="soft small">Sur ces ${eu(ry.prevu, true)}, ${eu(hb, true)} ne sont affectés à aucun poste : ils sont encore libres.</p>` : ''}
<h4>Ma santé financière</h4>${santeJour(c, ry)}`);
}
function avCourt(c) {
  const av = avOuvertes().reduce((x, o) => x + avReste(o), 0); if (!av || c.reste <= 0) return '';
  return `<p class="avc">↪️ ${c.reste > av ? `On vous doit ${eu(av, true)} : d'ici là, dépensez <b>${eu(c.reste - av, true)}</b> au plus.` : `On vous doit ${eu(av, true)} : d'ici là, votre compte est juste.`}</p>`;
}
function heroState(c) { const r = heroMsg(c); return r.e === 'endormie' ? r : { ...r, ...visage(c) }; }
function heroMsg(c) {
  heroAct = ''; heroCourt = '';
  const last = OPS.find(o => o.sens === 'sortie' && B.estNotee(o));
  const z = (F.jours0 || []).slice().sort().at(-1), lastD = [last?.date, z].filter(Boolean).sort().at(-1);
  const sansSaisie = lastD ? B.diffDays(lastD, today()) : B.diffDays(debutSuivi(), today());
  const mois = nomMois(c.start), debutJ = B.parse(debutSuivi()).getDate();
  if (c.budget + c.entrees <= 0) return { e: 'etonnee', p: 'mouth', btn: 'plan', txt: `Votre plan ne laisse rien pour le quotidien : ce qui part tout seul et ce que vous mettez de côté dépassent ce qui rentre. Rééquilibrez-le dans Mon plan.` };
  const libre = B.revenusMensuels(RECS) - prelMois() - VIECATS.reduce((x, k) => x + ((F.reglages.budgetsCat || {})[k] || 0), 0) - epPlan();
  // Des charges trimestrielles réglées sur le quotidien (provision pas encore remplie) expliquent le rouge : on le dit d'abord.
  const chQ = OPS.filter(o => o.chg && o.sens === 'sortie' && !o.provision && B.estNotee(o) && o.date >= c.start && o.date < c.next && o.date >= debutSuivi()).reduce((x, o) => x + o.montant, 0);
  if (c.reste < 0 && chQ >= -c.reste * 0.5) return { e: 'etonnee', p: 'mouth', txt: `Votre quotidien ${deMois(c.start)} porte ${eu(chQ, true)} de charges trimestrielles, payées avant que votre provision soit remplie : c'est ce qui le fait passer sous zéro. Sans elles, il vous resterait ${eu(c.reste + chQ, true)}. Ensuite, c'est votre provision qui les paiera.${libre < 0 ? ` Par ailleurs, votre plan met de côté ${eu(-libre, true)} de plus par mois que ce qui reste après votre quotidien : revoyez un montant dans Mon plan.` : ''}`, ...(libre < 0 ? { btn: 'plan' } : {}) };
  if (c.reste < 0 && libre <= -100) return { e: 'etonnee', p: 'mouth', btn: 'plan', txt: `Votre plan met de côté ${eu(-libre, true)} de plus par mois que ce qui reste après votre quotidien. Du coup, il reste peu pour vos dépenses. Revoyez un montant dans Mon plan.` };
  if (c.reste < 0) return { e: 'inquiete', p: 'bite', txt: `Vous avez dépensé ${eu(-c.reste, true)} de plus que votre quotidien prévu pour ${mois} (${eu(c.budget + c.entrees, true)}). On lève le pied jusqu'à la fin du mois ?` };
  if (c.part < 1 && B.diffDays(debutSuivi(), today()) < 14) return { e: 'clin-doeil', p: 'point', txt: `Bienvenue ! ${cap(mois)} était déjà entamé : votre quotidien est compté à partir du ${debutJ}, soit ${eu(c.budget, true)} pour ${Math.round(c.part * B.diffDays(c.start, c.next))} jours.` };
  if (sansSaisie >= 3) return { e: 'endormie', txt: `Pas de dépense notée depuis ${sansSaisie} jours. Un petit rattrapage ?` };
  const ry = rythme(c);
  // Quelques euros d'avance ne sont pas un signal : on tolère 3 % du mois (20 € au moins) avant d'en parler.
  if (ry.prevu > 0 && ry.ecart > Math.max(2000, ry.prevu * 0.03)) { const fort = ry.ecart > ry.prevu * 0.1; return { e: fort ? 'inquiete' : 'etonnee', p: fort ? undefined : 'mouth', txt: `${fort ? 'Vous dépensez plus vite que prévu' : 'Un peu en avance sur le prévu'} : ${eu(ry.ecart, true)} de plus qu'à ce stade du mois. ${avanceCause(c, ry)}` }; }
  const sr = B.serieActuelle(OPS, today(), joursSerie());
  if (sr >= 3) return { e: 'fiere', p: 'rest', txt: `${sr} jours d'affilée à noter vos dépenses. Continuez !` };
  const top = B.priorites(avisData().x, 1)[0];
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
    ['Notez 3 jours de suite', 'Même les jours sans dépense : un geste suffit. C\'est l\'habitude qui fait tout.', B.serieMax(OPS, joursSerie()) >= 3, null],
    ['Comparez avec votre compte', 'Votre solde du jour face à ce que prévoit Pépite : un écart se repère et se règle tout de suite.', !!F.verif, 'cpt']
  ];
  const n = st.filter(x => x[2]).length;
  if (n === st.length) return '';
  return `<section class="card pp"><h3>Vos premiers pas <small>${n} sur ${st.length}</small></h3>${st.map(([t, sub, ok, act]) => `<div class="ppl${ok ? ' ok' : ''}"><span class="ppc">${ok ? '✓' : ''}</span><span><b>${t}</b><small>${sub}</small></span>${!ok && act ? `<button class="btn sm" data-act="${act === 'plan' ? 'go' : act}" ${act === 'plan' ? 'data-v="plan"' : ''}>${act === 'calc' ? 'Voir' : act === 'add' ? 'Noter' : act === 'cpt' ? 'Comparer' : 'Ouvrir'}</button>` : ''}</div>`).join('')}
<button class="link" data-act="ppoff">Masquer</button></section>`;
}
// Ce qu'il y a à cocher : l'épargne du mois, et ce qu'on règle soi-même (argent de poche).
function todoCard() {
  const due = B.pending(RECS.filter(r => r.sens === 'sortie' && !isAuto(r) && !(r.lienPepite && F.reglages.pocheReel)), OPS, B.moisPrecedent(B.debutMois(today())), B.moisSuivant(today()), B.depuisOf(F)).filter(x => x.d <= today() && x.d >= debutSuivi() && epActif(x.r, B.debutMois(x.d)));
  const items = [];
  for (const x of due.slice(0, 6)) items.push(`<div class="todo"><span class="cic">${recIc(x.r)}</span><span class="opt"><b>${esc(x.r.libelle)}</b><small>${B.estEpargne(x.r) ? `${B.CATS[x.r.categorie].label} · ` : ''}${eu(x.r.montant)} · ${dShort(x.d)} · <button class="link" data-act="occedit" data-r="${x.r.id}" data-d="${x.d}">${B.estEpargne(x.r) ? 'autre montant' : 'modifier'}</button></small></span><button class="btn gr sm" data-act="occok" data-r="${x.r.id}" data-d="${x.d}">C'est fait</button></div>`);
  { const m = moisDe(B.debutMois(today())), aj = ajustEp(m); if (aj && lignesEp().length) items.unshift(`<p class="small aj">💡 Ce mois-ci, mettez <b>${eu(Math.abs(aj), true)} ${aj < 0 ? 'de moins' : 'de plus'}</b> de côté que d'habitude (${aj < 0 ? 'mois chargé' : 'rattrapage du mois chargé'}).</p>`); }
  return items.length ? `<section class="card"><h3>À cocher</h3>${items.join('')}</section>` : '';
}
// Le quotidien du mois, poste par poste : dépensé, budget, moyenne.
function quotCard(c) {
  const bc = F.reglages.budgetsCat || {}, moy = moyennes() || {}, by = {}, tps = rythme(c).temps;
  const dep = c.part < 1 ? debutSuivi() : c.start, k1 = v => Math.round(v * c.part / 100) * 100;
  for (const o of OPS) if (o.date >= dep && o.date < c.next && B.valDep(o) && B.estNotee(o)) by[B.catDep(o)] = (by[B.catDep(o)] || 0) + B.valDep(o);
  const imp = by.imprevu || 0; delete by.imprevu;
  for (const k of Object.keys(bc)) if (bc[k] && !(k in by)) by[k] = 0;
  const alerte = ([k, v]) => { const b = bc[k] ? Math.round(bc[k] * c.part / 100) * 100 : 0; return b && v > b ? 2 : b && v > b * tps / 100 + b * 0.1 ? 1 : 0; };
  const rows0 = Object.entries(by).sort((a, b) => alerte(b) - alerte(a) || (bc[b[0]] || b[1]) - (bc[a[0]] || a[1])), rows = quotAll ? rows0 : rows0.slice(0, 3);
  if (!rows.length && !imp) return '';
  return `<section class="card"><h3>Mon quotidien ${deMois(c.start)}</h3>${quotAll ? serreLigne() : ''}${ticketsOn() ? `<p class="small">🍽️ Titres-restaurant : <b>${eu(Math.max(0, ticketsSolde()), true)}</b> disponibles</p>` : ''}${rows.map(([k, v0]) => { const cat = B.CATS[k] || B.CATS.divers, bud = bc[k] ? k1(bc[k]) : 0, v = Math.max(0, v0), plus = v0 < 0 ? ` · ${eu(-v0, true)} remboursés en plus, rendus au mois` : '', ov = bud && v > bud;
    const vite = bud && v > bud * tps / 100 + bud * 0.1;
    return `<div class="poste"><div class="envh"><b>${cat.ic} ${VIELBL[k] || cat.label}</b><span>${money(v, '', true)}${bud ? ` <small>/ ${eu(bud, true)}</small>` : ''}</span></div>${bud ? `<div class="gauge trait${ov ? ' over' : vite ? ' vite' : ''}" style="--c:var(--blue)"><i style="width:${Math.min(100, Math.round(v / bud * 100))}%"></i><em style="left:${tps}%"></em></div><small class="moy">${ov ? `dépassé de ${eu(v - bud, true)}` : `reste ${eu(bud - v, true)}`}${vite && !ov ? ' · en avance sur le mois' : ''}${plus}${quotAll && moy[k] != null ? ` · moyenne ${eu(moy[k], true)}` : ''}${quotAll && (F.reglages.base0 || {})[k] > (bc[k] || 0) ? ` · habituellement ${eu(F.reglages.base0[k], true)}` : ''}</small>` : moy[k] != null || plus ? `<small class="moy">${moy[k] != null ? `moyenne ${eu(moy[k], true)} par mois` : ''}${plus && moy[k] == null ? plus.slice(3) : plus}</small>` : ''}</div>`; }).join('')}
${rows0.length > rows.length ? `<button class="link more" data-act="quotall">Voir les ${rows0.length - rows.length} autres postes</button>` : quotAll && rows0.length > 3 ? '<button class="link more" data-act="quotall">Replier</button>' : ''}${imp ? `<div class="poste"><div class="envh"><b>⚡ Imprévus</b><span>${money(imp, '', true)}</span></div><small class="moy">Hors budgets : ils pèsent sur le mois, pas sur un poste.</small></div>` : ''}${quotAll ? `${quiLigne(c)}<p class="soft small">Total noté : ${eu(Math.max(0, c.depenses), true)}. <button class="link" data-act="quot">Modifier mes budgets</button></p>` : ''}</section>`;
}
// Jours sans saisie : on propose de les déclarer « sans dépense » pour garder la série.
// Premiers jours du suivi : ce qui commence, et ce qui ne compte pas (les essais du rodage).
// Jours qui comptent pour la série : journées sans dépense déclarées, et jours notés dont les essais ont été effacés.
const joursSerie = () => [...(F.jours0 || []), ...(F.joursVus || [])];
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
<section class="hero"><h3 class="htitle">Ma santé financière</h3>${(() => { const d0 = avisData(), x = d0.x.filter(i => i.niv), v = x.filter(i => i.niv === 'vert').length, top = B.priorites(d0.x, 1)[0];
  return `<div class="say">${MASCOT(top ? (top.niv === 'rouge' ? 'inquiete' : 'clin-doeil') : 'fiere', 'hm', top ? 'point' : 'wave')}<p>${top ? `À travailler d'abord : <b>${prioTxt(top)}</b>. ${avTxt('v', top, d0)}.` : 'Tout est au vert : votre budget respecte les repères courants.'}</p></div>
<button class="sfeux" data-act="diag" aria-label="Voir mon diagnostic">${x.map(i => `<span class="sf ${i.niv}"><i></i><small>${AVC[i.id]}</small></span>`).join('')}</button><button class="link sfl" data-act="diag">${v} au vert sur ${x.length} · voir mon diagnostic et quoi faire</button>`; })()}
<div class="cd"><span>📅 En <b>${nomMois(d)}</b>, vous aurez <b>${eu(quot, true)}</b> pour vivre${libre > 0 ? ` : votre quotidien (${eu(bud, true)}) et ${eu(libre, true)} encore libres` : ''}.</span><span>Le suivi démarre le 1er${j > 1 ? `, dans ${j} jours` : ', demain'}.</span></div></section>
<section class="card"><h3>Vos prochaines semaines</h3>${calendrierHTML(d, true)}</section>

${installCard()}${todoCard()}
${notees.length ? `<section class="card"><h3>Vos essais</h3>${notees.slice(0, 5).map(opRow).join('')}<p class="soft small">Ils ne comptent pas encore dans votre budget.</p></section>` : ''}
<button class="link howto" data-act="guidego">Comment ça marche ?</button>
</main>${tabbar()}`;
}
/* ---------- inviter à Pépite Cagnotte (règles et rythme : B.invitation) ---------- */
const lienCag = src => `https://matbeca.github.io/tresor-famille/?src=epargne-${src}`;
const INVITS = {
  enfants: ['Et vos enfants ?', 'Vous faites votre budget. Eux peuvent apprendre à faire le leur, dès 3 ans, avec Pépite Cagnotte.'],
  poche: ['Et s\'ils rangeaient leur argent de poche eux-mêmes ?', 'Dans Pépite Cagnotte, ils choisissent ce qu\'ils dépensent et ce qu\'ils gardent. Le montant se retrouve tout seul dans votre plan.'],
  marche: ['Vous avancez. Et vos enfants ?', 'Vous avez déjà franchi une marche. Dans Pépite Cagnotte, ils mettent eux aussi de côté, pour leur propre projet.'],
  etrennes: ['Un billet de Mamie pour les étrennes ?', 'Avec Pépite Cagnotte, vos enfants décident quoi en faire : un plaisir maintenant, un projet plus tard.'],
  rentree: ['Nouvelle année, nouvel argent de poche ?', 'La rentrée est un bon moment pour commencer. Pépite Cagnotte propose un montant selon leur âge.'],
  vacances: ['L\'argent des glaces, c\'est eux qui le gèrent', 'Un petit budget de vacances, et vos enfants apprennent à le faire durer avec Pépite Cagnotte.']
};
// Des enfants dans le budget ? On ne le devine pas : il faut une ligne, un budget ou une dépense « enfants ».
const aEnfants = () => RECS.some(r => r.categorie === 'enfants' && r.actif !== false) || ((F.reglages.budgetsCat || {}).enfants || 0) > 0 || OPS.some(o => o.categorie === 'enfants' && o.sens === 'sortie');
function invitCourante() {
  if (!F || CAG === null || !opsOk || !recsOk) return null;
  return B.invitation({ today: today(), depuis: inscrit(), enfants: aEnfants(), dejaCagnotte: CAG || RECS.some(r => r.lienPepite), etat: F.cagProp,
    poche: RECS.some(r => estPoche(r) && r.actif !== false) || OPS.some(o => o.categorie === 'enfants' && /poche/i.test(o.note || '')), marche: Object.values(F.escalier || {}).some(m => m && m.ok) });
}
let invitNotee = '';
function invitCard() {
  const v = invitCourante(), T = v && INVITS[v.id.split('-')[0]]; if (!T) return '';
  if (v.nouveau && invitNotee !== v.id) { invitNotee = v.id; setTimeout(() => { updateDoc0(fRef(), { 'cagProp.id': v.id, 'cagProp.d': today(), 'cagProp.fin': false, [`cagProp.vus.${v.id}`]: today() }).catch(console.error); usage('cagVu'); }); }
  return `<section class="card cagcard"><button class="iconbtn" data-act="invitnon" aria-label="Fermer">✕</button><div>${MASCOT('clin-doeil', 'im', 'wave')}<span><h3>${T[0]}</h3><p>${T[1]}</p></span></div>
<div class="row"><button class="btn ghost sm" data-act="invitoui" data-id="${v.id}">Découvrir Pépite Cagnotte</button><button class="link" data-act="invitstop">Ne plus me le proposer</button></div></section>`;
}

function homeView() {
  if (enRodage()) return rodageView();
  const c = calc(), st = heroState(c), ry = rythme(c);
  if (st.p === 'wave') ls.set('pb-wave', today());
  const M = marches(), mc = marcheCourante(M), next = mc && mc.actions.find(a => !a.done);
  return `${topbar()}<main class="view">
<section class="hero hj${c.reste < 0 ? ' neg' : ''}"><button class="hjb" data-act="calc">
<span class="hjt">${MASCOT(st.e, 'hm', st.p)}<span><span class="lbl">Il vous reste en ${nomMois(c.start)}</span><strong>${money(c.reste, 'cdj', true)}</strong><span class="lbl">sur ${eu(ry.prevu, true)}</span></span></span>
<span class="pace"><span class="bar"><i class="${c.reste < 0 ? 'neg' : ry.ecart > ry.prevu * 0.1 ? 'over' : ''}" style="width:${ry.pct}%"></i><em style="left:${ry.temps}%"></em></span></span>
<span class="hjm"><b>${heroTitre(c, st, ry)}</b><span class="hjl">${heroAct ? 'Que faire ?' : 'Comprendre'} ${I.chev}</span></span></button>${avCourt(c)}
</section>
${(() => { const cp = cptCard(), al = cp.includes('pcc'); const F2 = [doublonCard(), chDblCard(), precCard(), pointCard(), al && cp, todoCard(), chCard(), cadCard(), chRappel(), moisChargeCard(), !al && cp, departCard(), premiersPas(c), cadInvit(), zeroCard(), installCard()].filter(Boolean); return F2.slice(0, 1).join('') + (F2.length > 1 ? (focusAll ? F2.slice(1).join('') + '<button class="link more" data-act="focusall">Replier</button>' : `<button class="link more" data-act="focusall">${F2.length - 1 > 1 ? `${F2.length - 1} autres choses à voir` : 'Une autre chose à voir'}</button>`) : ''); })()}

${avCard()}
${quotCard(c)}
<section class="card"><h3>Dernières dépenses notées</h3>${OPS.filter(o => o.via !== 'auto').length ? OPS.filter(o => o.via !== 'auto').slice(0, 3).map(opRow).join('') + `<button class="link" data-act="go" data-v="hist">Tout l'historique</button>` : `<p class="soft">Rien pour l'instant. Touchez le bouton + pour noter votre première dépense.</p>`}</section>
${invitCard()}
<button class="link howto" data-act="guidego">Comment ça marche ?</button>
</main>${tabbar()}`;
}

/* ---------- mon plan ---------- */
const LOGRULE = 'Un crédit immobilier est une charge, qu\'il s\'agisse de votre résidence principale ou d\'un bien que vous louez : vous êtes engagé jusqu\'au bout. Les loyers que vous percevez vont dans « Ce qui rentre ».';
// Lignes d'épargne : nom, famille, automatique ou à cocher, montant.
const epLignes = L => L.filter(r => r.categorie !== 'provision').map(r => `<button class="op" data-act="recedit" data-id="${r.id}" data-b="plan"><span class="cic">${recIc(r)}</span><span class="opt"><b>${esc(r.libelle)}</b><small><span class="dot" style="background:${FAMCOL[r.categorie]}"></span>${B.FAMILLES[r.categorie].precaution ? 'Précaution, pour les imprévus' : r.categorie === 'epenfants' ? 'Pour les enfants' : B.CATS[r.categorie].label} · ${isAuto(r) ? 'automatique' : 'à cocher'}</small></span><span class="opm">${money(B.mensuel(r), '', true)}</span></button>`).join('');
// Bloc 2 : avec ce qui reste, ce que je place (et où) et ce que je garde en épargne de précaution.
function epSection(reste) {
  const L = lignesEp().filter(r => !provSubie(r)).sort((a, b) => B.mensuel(b) - B.mensuel(a)), tot = epChoix(), rev = B.revenusMensuels(RECS);
  const estEpa = r => B.FAMILLES[r.categorie].precaution || r.categorie === 'epenfants';
  const plac = L.filter(r => !estEpa(r) && !B.FAMILLES[r.categorie].provision), prec = L.filter(estEpa), prov = L.filter(r => B.FAMILLES[r.categorie].provision);
  const sum = A => A.reduce((x, r) => x + B.mensuel(r), 0), libre = reste - tot;
  const fam = {}; for (const r of L) fam[r.categorie] = (fam[r.categorie] || 0) + B.mensuel(r);
  const pc = v => tot ? Math.round(v / tot * 100) : 0, perte = L.filter(r => B.FAMILLES[r.categorie].perte).reduce((x, r) => x + B.mensuel(r), 0);
  const cible = besoin() * (F.reglages.moisCoussin || 3);
  return `<section class="card ep"><h3>2. Ce que je mets de côté chaque mois</h3>
<p class="soft small">Une fois payé tout ce qui est subi, vous pouvez mettre de côté <b>${eu(reste, true)}</b> par mois. Décidez ce que vous provisionnez pour vos projets, épargnez et placez : c'est votre objectif, Pépite vous aide à le tenir. Tous les montants de ce bloc sont mensuels.</p>
${objLigne()}
<h4>🎯 Mes provisions pour des projets <span class="iv">${money(sum(prov), '', true)}</span></h4>
${prov.map(r => `<button class="op" data-act="recedit" data-id="${r.id}" data-b="plan"><span class="cic">${recIc(r)}</span><span class="opt"><b>${esc(r.libelle)}</b><small>${isAuto(r) ? 'automatique' : 'à cocher'}${!epActif(r, B.debutMois(today())) ? ` · à partir ${deMois(epDes(r))}` : ''}${estCh(r) && (r.charges || []).length ? ` · paie ${et((r.charges || []).map(c => esc(c.l)))}` : ''}</small></span><span class="opm">${money(B.mensuel(r), '', true)}</span></button>`).join('') || '<p class="soft small">Vacances, Noël, entretien de la voiture… Mettez de côté chaque mois, puis payez avec : la dépense ne pèsera pas sur votre quotidien du mois.</p>'}
<button class="link" data-act="provnew">+ Ajouter une provision</button>
<h4>💰 Mon épargne <span class="iv">${money(sum(prec), '', true)}</span></h4>
${epLignes(prec) || '<p class="soft small">D\'abord une épargne de précaution : un livret disponible à tout moment, pour les imprévus. C\'est par là qu\'on commence.</p>'}
<button class="link" data-act="epanew">+ Ajouter une épargne</button>
<h4>📈 Mes placements <span class="iv">${money(sum(plac), '', true)}</span></h4>
${epLignes(plac) || '<p class="soft small">Pour le long terme : bourse, assurance-vie, immobilier, crypto… C\'est vous qui choisissez : l\'appli ne recommande aucun placement.</p>'}
<button class="link" data-act="recnew" data-v="epargne" data-c="bourse">+ Ajouter un placement</button>
${(() => { const P = RECS.filter(r => B.estEpargne(r) && r.actif === false); return P.length ? `<h4>En pause</h4><p class="soft small">Ces lignes ne comptent plus dans votre plan. Touchez-en une pour la reprendre.</p>${P.map(r => `<button class="op" data-act="recedit" data-id="${r.id}" data-b="plan"><span class="cic">⏸️</span><span class="opt"><b>${esc(r.libelle)}</b><small>en pause${r.categorie === 'provision' ? ` · cagnotte : ${eu(cagnotte(r.id), true)}` : ''}</small></span><span class="opm">${money(r.montant, '', true)}</span></button>`).join('')}` : ''; })()}
${libre > -100 ? `<div class="pl total"><span><b>Encore libre</b><small>${libre > 0 ? 'Reste sur votre compte : vous pouvez le dépenser, ou le placer.' : 'Tout est réparti.'}</small></span><span class="iv">${money(Math.max(0, libre), '', true)}</span></div>` : `<div class="pl total manque"><span><b>Il manque ${eu(-libre, true)} pour y arriver</b><small>Votre objectif dépasse ce qui reste après votre quotidien : la différence est à trouver dans vos budgets ou vos charges.</small></span><button class="btn gr sm" data-act="go" data-v="objectif">Y arriver</button></div>`}
${tot ? `<div class="rbar">${Object.entries(fam).map(([k, v]) => `<i style="flex:${v};background:${FAMCOL[k]}"></i>`).join('')}</div><p class="soft small">${pc(sum(prec))} % disponible à tout moment sans risque de perte, ${pc(perte)} % avec un risque de perte en capital.</p>` : ''}
<div class="row"><button class="btn ghost sm" data-act="familles">Les familles de placement</button></div></section>
${stockSection(prov)}`;
}
// Bloc 3 : ce que j'ai déjà de côté, et à quoi chaque somme sert. Les placements varient : Pépite ne suit pas leur valeur.
function prochainVers(r) {
  if (!isAuto(r) || r.actif === false) return '';
  const k = B.debutMois(today()), q = RM(r, moisDe(k)) || r, d = epActif(r, k) && !B.coche(r, OPS, moisDe(k)) ? B.occurrences(q, k, B.moisSuivant(k)).find(x => x > today()) : null;
  return d ? ` · ${eu(q.montant, true)} le ${dShort(d)}` : '';
}
const cadProch = r => { const e = B.evtCadeaux(r.cad.P, today(), B.addDays(today(), 366)).find(x => !(r.cad.faits || {})[x.k]); return e ? `prochain : ${e.noel ? 'Noël' : esc(e.l)}, ${dShort(e.d)}` : 'provision'; };
function stockSection(prov) {
  const ep = epargne(), cible = besoin() * (F.reglages.moisCoussin || 3), PV = RECS.filter(r => B.estEpargne(r) && r.categorie === 'provision' && (r.actif !== false || cagnotte(r.id) > 0)), pt = provTotal();
  const pct = cible ? Math.min(100, Math.round(ep / cible * 100)) : 0;
  return `<section class="card ep"><h3>3. Ce que j'ai déjà de côté</h3>
<p class="soft small">L'argent déjà mis à l'abri, et à quoi il sert.</p>
<h4>🎯 Pour des dépenses prévues <span class="iv">${money(pt, '', true)}</span></h4>
${PV.map(r => `<button class="op" data-act="recedit" data-id="${r.id}" data-b="plan"><span class="cic">${recIc(r)}</span><span class="opt"><b>${esc(r.libelle)}</b><small>${estCh(r) && (r.charges || []).length ? `paie ${et((r.charges || []).map(c => esc(c.l)))}` : r.cad ? cadProch(r) : 'provision'}${!cagnotte(r.id) && r.actif !== false && !epActif(r, B.debutMois(today())) ? ` · premier versement ${deMois(epDes(r))}` : prochainVers(r)}</small></span><span class="opm">${money(Math.max(0, cagnotte(r.id)), '', true)}</span></button>`).join('') || '<p class="soft small">Aucune provision pour l\'instant.</p>'}
<h4>🛟 Pour les imprévus <span class="iv">${money(ep, '', true)}</span></h4>
<button class="pl sub" data-act="epedit"><span><b>Épargne de précaution</b><small>${cible ? `${pct} % de votre objectif : ${F.reglages.moisCoussin || 3} mois de dépenses essentielles, soit ${eu(cible, true)}` : 'disponible à tout moment'}</small></span><span class="iv">${money(ep, '', true)}</span>${I.chev}</button>
${cible ? `<div class="pace"><div class="bar"><i style="width:${pct}%"></i></div></div>` : ''}
<div class="pl total"><span><b>Total de côté</b><small>hors placements, dont la valeur varie et n'est pas suivie ici</small></span><span class="iv">${money(ep + pt, '', true)}</span></div></section>`;
}
function famillesSheet() {
  return simpleSheet('Les familles de placement', `<p class="soft">Des repères généraux pour comprendre où va votre argent. Ce n'est pas un conseil : chaque placement a ses propres règles.</p>
${B.EPARGNE_CATS.map(k => { const f = B.FAMILLES[k], c = B.CATS[k]; return `<div class="fam"><span class="cic" style="box-shadow:inset 0 -4px 0 ${FAMCOL[k]}">${c.ic}</span><div><b>${c.label}</b><small>${f.ex}</small><p>${cap(f.dispo)} · ${f.risque}.</p></div></div>`; }).join('')}
<p class="soft small">Pour choisir un placement adapté à votre situation, adressez-vous à un conseiller en investissements financiers (CIF) enregistré à l'Orias.</p>`);
}
function planView() {
  const R = F.reglages, rev = B.revenusMensuels(RECS), prel = prelMois();
  const sub = subMois(), bud = VIECATS.reduce((x, k) => x + ((R.budgetsCat || {})[k] || 0), 0), reste = rev - prel - sub - bud;
  const row = (act, extra, t, sub, v) => `<button class="pl" data-act="${act}" ${extra}><span><b>${t}</b><small>${sub}</small></span><span class="iv">${v}</span>${I.chev}</button>`;
  return `${topbar()}<main class="view"><h2>Mon plan</h2>
<section class="card plan"><h3>1. Chaque mois</h3>
${row('recs', 'data-v="entree"', 'Ce qui rentre', 'Salaires, loyers perçus, allocations', `<span class="g">+${money(rev, '', true)}</span>`)}
${row('recs', 'data-v="sortie"', 'Ce qui part tout seul', blocRecs().length ? 'Dont des charges trimestrielles à ranger dans votre provision' : 'Loyer ou crédit de la maison, énergie, assurances, abonnements…', `−${money(prel, '', true)}`)}
${sub || provCh() ? row('subies', '', 'Mes dépenses certaines à venir', `Lissées chaque mois : ${et(lignesEp().filter(provSubie).map(r => esc(r.libelle).toLowerCase()))}`, `−${money(sub, '', true)}`) : ''}
${row('quot', '', 'Ce qui va partir au cours du mois', serre() ? `Votre quotidien, serré de ${eu(serre(), true)} par mois` : 'Votre quotidien : courses, carburant, sorties…', `−${money(bud, '', true)}`)}
<div class="pl total"><span><b>Ce que je peux vraiment mettre de côté</b><small>une fois payé tout ce qui est subi</small></span><span class="iv ${reste < 0 ? 'neg' : ''}">${money(reste, '', true)}</span></div>
${reste < 0 ? '<p class="warn small">Vos dépenses dépassent vos revenus. Avant d\'épargner, revoyez ce qui part tout seul ou votre quotidien.</p>' : ''}</section>
${epSection(reste)}
<h4>4. Mon diagnostic</h4>
${diagCard(avisData())}
</main>${tabbar()}`;
}

/* ---------- cadeaux : anniversaires et Noël, préparés toute l'année (calculs : B.planCadeaux) ---------- */
const cadRec = () => RECS.find(r => r.categorie === 'provision' && r.cad) || null;
// « Cadeaux » seul prêtait à confusion avec les cadeaux faits à d'autres (filleuls, amis) : la provision dit ce qu'elle couvre.
const CADLIB = 'Anniversaires et Noël';
function cadNom() { const r = cadRec(); if (r && r.libelle === 'Cadeaux') updateDoc0(doc(col('recurrences'), r.id), { libelle: CADLIB }).catch(() => {}); }
// Tous les anniversaires et Noël à venir sur un an (et ceux des deux dernières semaines), pas encore réglés : pour acheter en avance.
function cadProchains() {
  const r = cadRec(); if (!r || r.actif === false) return [];
  const t = today(), ne = r.creeLe ? B.key(new Date(r.creeLe)) : '';
  return B.evtCadeaux(r.cad.P, B.addDays(t, -14), B.addDays(t, 366)).filter(e => e.d >= ne && !(r.cad.faits || {})[e.k]);
}
const cadNomEvt = e => e.noel ? 'Noël' : `l'anniversaire ${dePrenom(esc(e.l || '?'))}`;
// Anniversaires et Noël en cours (de 3 semaines avant, 6 pour Noël, à 2 semaines après), pas encore réglés.
function cadFenetre() {
  const r = cadRec(); if (!r || r.actif === false) return [];
  const t = today(), ne = r.creeLe ? B.key(new Date(r.creeLe)) : '';
  return B.evtCadeaux(r.cad.P, B.addDays(t, -14), B.addDays(t, 46)).filter(e => e.d >= ne && e.d <= B.addDays(t, e.noel ? 45 : 21) && !(r.cad.faits || {})[e.k]);
}
const dePrenom = l => /^[aeiouyhàâéèêëîïôöùûü]/i.test(l || '') ? `d'${l}` : `de ${l}`;
const cadDep = k => OPS.filter(o => o.cad === k && o.sens === 'sortie').reduce((x, o) => x + o.montant, 0);
const cadTitre = e => e.noel ? 'Noël' : `Anniversaire ${dePrenom(esc(e.l || '?'))}`;
// Une provision déjà créée pour Noël ou les cadeaux : on la reprend, avec sa cagnotte, plutôt que d'en ouvrir une deuxième.
const cadAncienne = () => { const L = lignesProv().filter(r => !r.cad && !estCh(r) && /no[ëe]l|cadeau|anniv/i.test(r.libelle || '')); return L.length === 1 ? L[0] : null; };
const cadPers = (o = {}) => ({ id: newId(), l: '', j: '', mo: '', aE: '', fE: '', nE: '', ...o });
function cadOuvre() {
  const r = cadRec() || cadAncienne(), E = v => v ? inEuro(v) : '';
  const P = r && r.cad ? r.cad.P.map(p => ({ ...p, aE: E(p.a), fE: E(p.f), nE: E(p.n) })) : KB.length ? KB.map(k => cadPers({ kid: k.id, l: k.l, j: k.j, mo: k.mo })) : [cadPers()];
  arm = null; sheet = { t: 'cad', rid: r ? r.id : null, cad: { P, jour: (r || lignesProv()[0] || {}).jour || 5, auto: r ? isAuto(r) : false, baisse: true } };
}
const cadLus = () => sheet.cad.P.map(p => ({ id: p.id, ...(p.kid ? { kid: p.kid } : {}), l: (p.l || '').trim().slice(0, 30), j: Number(p.j) || 0, mo: Number(p.mo) || 0, a: parseEuro(p.aE) || 0, f: parseEuro(p.fE) || 0, n: parseEuro(p.nE) || 0 })).filter(p => p.l || p.a || p.f || p.n);
// Le versement de ce mois-ci est-il déjà passé (ou la ligne trop récente) ? Alors on compte à partir du mois prochain.
function cadPlan(P) {
  const r = RECS.find(x => x.id === sheet.rid), jour = Number(sheet.cad.jour) || 5, k = B.debutMois(today()), m = moisDe(k), d = B.occurrences({ jour }, k, m.next)[0];
  const verse = !!r && (!!B.coche(r, OPS, m) || (((F.provAuto || {})[r.id] || {})[k] || 0) > 0), depart = verse || (!r && d < today()) ? m.next : k, paye = {};
  for (const o of OPS) if (o.cad && o.sens === 'sortie') paye[o.cad] = (paye[o.cad] || 0) + o.montant;
  for (const f of Object.keys((r && r.cad && r.cad.faits) || {})) paye[f] = 1e9;
  return { ...B.planCadeaux(P, { today: today(), depart, jour, c0: r ? Math.max(0, cagnotte(r.id)) : 0, paye }), verse, depart };
}
function cadSheet() {
  const c = sheet.cad, r = RECS.find(x => x.id === sheet.rid), neuf = !r || !r.cad, P = cadLus(), p = cadPlan(P), b0 = (F.reglages.budgetsCat || {}).cadeaux || 0, opt = (v, l, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`;
  const amt = (i, k, l) => `<label>${l}<span class="amt"><input inputmode="decimal" data-f="sheet.cad.P.${i}.${k}" value="${esc(c.P[i][k] || '')}" placeholder="0"><b>€</b></span></label>`;
  const un = c.P[0], copie = c.P.length > 1 && un && (un.aE || un.fE || un.nE) && c.P.slice(1).some(x => !x.aE && !x.fE && !x.nE), abs = KB.filter(k => !c.P.some(x => x.kid === k.id));
  return simpleSheet('🎁 Anniversaires et Noël', `<p class="soft small">Anniversaires et Noël, réunis dans une seule provision. Un peu chaque mois, et le jour venu l'argent est là.${c.P.some(x => x.kid) ? ' Prénoms et dates viennent de Pépite Cagnotte.' : ''}</p>
${r && !r.cad ? `<p class="hint">Votre provision « ${esc(r.libelle)} » devient « Cadeaux »${cagnotte(r.id) > 0 ? ` et garde ses ${eu(cagnotte(r.id), true)}` : ''}.</p>` : ''}
${c.P.map((x, i) => `<div class="cadp"><div class="xh"><input data-f="sheet.cad.P.${i}.l" value="${esc(x.l)}" placeholder="Prénom" maxlength="30" aria-label="Prénom"><button class="iconbtn" data-act="cadmoins" data-i="${i}" aria-label="Retirer ${esc(x.l || 'cette personne')}">✕</button></div>
<div class="cadd"><span>Anniversaire</span><select data-f="sheet.cad.P.${i}.j" aria-label="Jour">${opt('', 'jour', x.j)}${Array.from({ length: 31 }, (_, d) => opt(d + 1, d + 1, x.j)).join('')}</select><select data-f="sheet.cad.P.${i}.mo" aria-label="Mois">${opt('', 'mois', x.mo)}${MOIS.map((n, k) => opt(k + 1, n, x.mo)).join('')}</select></div>
<div class="cada">${amt(i, 'aE', 'Cadeau')}${amt(i, 'fE', 'Fête')}${amt(i, 'nE', 'Noël')}</div>${(x.aE || x.fE) && !(Number(x.j) && Number(x.mo)) ? '<p class="small warn">Indiquez le jour et le mois pour compter cet anniversaire.</p>' : ''}</div>${!i && copie ? '<button class="link" data-act="cadcopie">Mettre les mêmes montants aux autres</button>' : ''}`).join('')}
<div class="row">${abs.map(k => `<button class="btn ghost sm" data-act="cadplus" data-k="${k.id}">+ ${esc(k.l)}</button>`).join('')}<button class="btn ghost sm" data-act="cadplus">+ Ajouter quelqu'un</button></div>
${p.an ? `<section class="cadr" aria-live="polite"><p class="cadn"><b>${eu(p.n, true)}</b> par mois</p><p class="small">Toujours le même montant : ${eu(p.an, true)} sur l'année, divisés par 12.${p.evts.some(e => e.manque) ? ' La première année, ce qui manque passe sur votre quotidien.' : ''}</p><ul>${p.evts.filter(e => e.m).map(e => `<li><span>${e.noel ? '🎄' : '🎂'} ${cadTitre(e)}<small>${dShort(e.d)}${e.manque >= 100 ? e.manque < e.m ? ` · dont ${eu(e.manque, true)} sur votre quotidien` : ' · sur votre quotidien cette fois' : ''}</small></span><b>${eu(e.m, true)}</b></li>`).join('')}</ul></section>` : ''}
<label>Mis de côté le<select data-f="sheet.cad.jour">${Array.from({ length: 31 }, (_, d) => opt(d + 1, `${jr(d + 1)} du mois`, c.jour)).join('')}</select></label>
<label class="chk"><input type="checkbox" data-f="sheet.cad.auto" ${c.auto ? 'checked' : ''}><span>J'ai programmé un virement automatique${p.an ? ` de ${eu(p.n, true)}` : ''}. Sinon, Pépite vous le rappellera chaque mois dans « À cocher ».</span></label>
${neuf && b0 && p.an ? `<label class="chk"><input type="checkbox" data-f="sheet.cad.baisse" ${c.baisse ? 'checked' : ''}><span>Baisser le budget Cadeaux de mon quotidien de ${eu(b0, true)} à ${eu(Math.max(0, b0 - p.n), true)} par mois, pour ne pas compter ces cadeaux deux fois.</span></label>` : ''}
<div class="row">${r && r.cad ? `<button class="btn danger sm" data-act="caddel">${arm === 'caddel' ? `Confirmer${cagnotte(r.id) > 0 ? ` : ${eu(cagnotte(r.id), true)} ne seront plus suivis` : ''}` : 'Supprimer'}</button>` : ''}<button class="btn" data-act="cadsave">Enregistrer</button></div>`);
}
async function cadSave() {
  const P = cadLus(), p = cadPlan(P), c = sheet.cad, r = RECS.find(x => x.id === sheet.rid), k = B.debutMois(today());
  if (!p.an) return flash('Indiquez au moins un montant', 'Et la date, pour un anniversaire.');
  if (P.some(x => (x.a || x.f) && !(x.j && x.mo))) return flash('Il manque une date d\'anniversaire');
  if (P.some(x => !x.l)) return flash('Il manque un prénom');
  const cad = { P, faits: (r && r.cad && r.cad.faits) || {} };
  const data = { libelle: CADLIB, ic: '🎁', sens: 'sortie', categorie: 'provision', frequence: 'mensuelle', montant: p.n, jour: Number(c.jour) || 5, actif: true, manuel: !c.auto, subie: false, cad };
  if (c.auto && (!r || r.virM !== p.n)) { data.vir = today(); data.virM = p.n; }
  const b = writeBatch(db), up = { 'reglages.cadVu': today() }, b0 = (F.reglages.budgetsCat || {}).cadeaux || 0;
  // Versement du mois déjà passé : il garde son montant, le nouveau compte à partir du mois suivant.
  if (r) b.update(doc(col('recurrences'), r.id), { ...data, avant: p.verse && r.montant !== p.n ? { montant: (RM(r, moisDe(k)) || r).montant, des: B.moisSuivant(k) } : deleteField() });
  else b.set(doc(col('recurrences')), { ...data, creeLe: Date.now(), debut: p.depart });
  if ((!r || !r.cad) && b0 && c.baisse) { const bc = { ...F.reglages.budgetsCat, cadeaux: Math.max(0, b0 - p.n) }; Object.assign(up, majHabituels(bc)); up['reglages.budgetsCat'] = bc; up['reglages.vieCourante'] = VIECATS.reduce((x, q) => x + (bc[q] || 0), 0) || null; }
  b.update(fRef(), up); await b.commit();
  sheet = null; flash('Anniversaires et Noël prêts', `${eu(p.n, true)} de côté chaque mois, à partir ${deMois(p.depart)}.`);
}
// À l'approche d'un anniversaire (trois semaines) ou de Noël (six semaines), et jusqu'à deux semaines après.
// La provision paie les dépenses d'un anniversaire restées sur le quotidien, jusqu'au dernier euro :
// la dernière est coupée en deux (une part payée par la provision, le reste sur le quotidien).
async function cadPayer(k) {
  const r = cadRec(); if (!r) return;
  let reste = Math.max(0, cagnotte(r.id)), pris = 0;
  const L = OPS.filter(o => o.cad === k && o.sens === 'sortie' && !o.provision).sort((a, b) => a.date < b.date ? -1 : 1);
  for (const o of L) {
    if (reste <= 0) break;
    if (o.montant <= reste) { await updateDoc(doc(col('operations'), o.id), { provision: r.id, quot: deleteField() }); reste -= o.montant; pris += o.montant; }
    else {
      const { id, ...rest } = o;
      await updateDoc(doc(col('operations'), o.id), { montant: reste, provision: r.id, quot: deleteField() });
      await addDoc(col('operations'), { ...rest, montant: o.montant - reste, provision: null, quot: true, creeLe: Date.now() });
      pris += reste; reste = 0;
    }
  }
  if (pris) await updateDoc(fRef(), { [fondsPath(r.id)]: increment(-pris) });
  const quot = L.reduce((x, o) => x + o.montant, 0) - pris;
  flash(pris ? `${eu(pris, true)} payés par votre provision` : 'Votre provision est vide', pris ? `Virez ${eu(pris, true)} de votre épargne vers votre compte courant.${quot > 0 ? ` ${eu(quot, true)} restent sur votre quotidien.` : ''}` : 'Ces dépenses restent sur votre quotidien.');
  render();
}
function cadCard() {
  const r = cadRec(), L = cadFenetre();
  if (!L.length) return '';
  return `<section class="card"><h3>🎁 ${L.length > 1 ? 'Des cadeaux à prévoir' : `${cadTitre(L[0])}, le ${dLong(L[0].d)}`}</h3>${L.map(e => {
    const dep = cadDep(e.k), ca = Math.max(0, cagnotte(r.id)), ec = dep - e.m;
    return `<div class="dbl"><p>${L.length > 1 ? `<b>${cadTitre(e)}</b>, le ${dLong(e.d)}<br>` : ''}${money(e.m, '', true)} prévus${e.f ? `, dont ${money(e.f, '', true)} pour la fête` : ''}.${dep ? ` Déjà ${money(dep, '', true)} dépensés${ec > 0 ? ` : <b>${money(ec, '', true)} de plus que prévu</b>` : ec < 0 ? `, il reste ${money(-ec, '', true)}` : ', pile votre budget'}.` : ''}${dep >= e.m ? '' : `<br><span class="soft small">${ca >= e.m - dep ? `Votre provision est prête : ${eu(ca, true)} de côté.` : ca > 0 ? `${eu(ca, true)} de côté pour l'instant. Ce qui manque passera sur votre quotidien.` : 'Rien de côté pour l\'instant : il passera sur votre quotidien.'}</span>`}</p><div class="row"><button class="btn sm" data-act="cadnote" data-k="${e.k}">Ajouter une dépense</button><button class="btn ghost sm" data-act="cadfait" data-k="${e.k}">${arm === 'cadfait' + e.k ? 'Oui, fermer la carte' : 'Tout est payé'}</button></div>${arm === 'cadfait' + e.k ? `<p class="soft small">Plus rien à acheter pour ${e.noel ? 'Noël' : `l'anniversaire ${dePrenom(esc(e.l || '?'))}`} ? La carte disparaît jusqu'à l'an prochain.</p>` : ''}${(() => { const nq = OPS.filter(o => o.cad === e.k && o.sens === 'sortie' && !o.provision).reduce((x, o) => x + o.montant, 0), p = Math.min(nq, ca); return p > 0 ? `<button class="btn gr sm" data-act="cadpayer" data-k="${e.k}" style="margin-top:8px">Payer ${eu(p, true)} de plus avec la provision</button>` : ''; })()}<button class="link small" data-act="caddeja" data-k="${e.k}">J'ai déjà payé une partie</button></div>`;
  }).join('')}${L.filter(e => e.noel).map(e => cadNoelDetail(r, e)).join('')}</section>`;
}
// Noël reste une seule enveloppe, mais chaque personne garde son budget et ce qui a été dépensé pour elle.
function cadNoelDetail(r, e) {
  const P = (r.cad.P || []).filter(x => x.n > 0), O = OPS.filter(o => o.cad === e.k && o.sens === 'sortie');
  if (!P.length) return '';
  const dep = id => O.filter(o => (o.cadP || '') === id).reduce((x, o) => x + o.montant, 0), commun = dep('');
  return `<div class="noelp">${P.map(x => { const d = dep(x.id), ec = d - x.n; return `<div class="pl"><span>${esc(x.l)}</span><span class="iv ${ec > 0 ? 'neg' : ''}">${eu(d, true)} <small class="soft">sur ${eu(x.n, true)}</small></span></div>`; }).join('')}${commun ? `<div class="pl"><span>Plusieurs d'entre eux</span><span class="iv">${eu(commun, true)}</span></div>` : ''}</div>`;
}
function cadInvit() {
  if (cadRec() || F.reglages.cadVu || !(KB.length || aEnfants()) || !RECS.length) return '';
  const d = KB.length > 1 ? `les anniversaires ${et(KB.map(k => dePrenom(esc(k.l))))}` : KB.length ? `l'anniversaire ${dePrenom(esc(KB[0].l))}` : 'les anniversaires';
  return `<section class="card"><h3>🎁 Préparer les anniversaires et Noël ?</h3><p class="small">Pépite répartit ${d} et Noël sur 12 mois : un peu chaque mois, et pas de mauvaise surprise en décembre.</p><div class="row"><button class="btn sm" data-act="cadgo">Préparer</button><button class="btn ghost sm" data-act="cadnon">Non merci</button></div></section>`;
}

/* ---------- analyse : où part l'argent, et pourquoi ça change ---------- */
const anMois = () => { const L = moisPasses(13); return { L, m: L.find(x => x.start === an.m) || L[0] }; };
const anLbl = k => posteLbl(k).replace(/ \(.*\)$/, '');
const posteIc = k => (B.CATS[k] || B.CATS.divers).ic;
const eus = v => `${v < 0 ? '−' : '+'}${eu(Math.abs(v), true)}`;
const mSigne = v => money(v, '', true).replace(eu(v, true), eus(v));
const fois = n => `${n} dépense${n > 1 ? 's' : ''}`;
const cache = () => discret && !reveal;
function anGraphe(L, m) {
  const k = an.k, val = p => B.notees(OPS, p, k).reduce((x, o) => x + B.valDep(o), 0), parMois = an.g === 'mois';
  let bar, max, ligne = 0;
  if (parMois) {
    const T = [...L].reverse().slice(-12).map(x => ({ x, v: Math.max(0, val(x)) })), c = m.start === curMois().start ? calc() : bilanMois(m);
    ligne = k ? (F.reglages.budgetsCat || {})[k] || 0 : Math.max(0, c.budget + c.entrees);
    max = Math.max(1, ligne, ...T.map(t => t.v)) * 1.1;
    bar = T.map(({ x, v }) => { const n = nomMois(x.start), l = T.length > 7 ? cap(n[0]) : cap(MOISC[B.parse(x.start).getMonth()]); return `<button data-act="anm" data-m="${x.start}" aria-pressed="${x.start === m.start}" aria-label="${cap(nomMois(x.start, true))}${cache() ? '' : ` : ${eu(v, true)}`}"><i style="height:${(v / max * 100).toFixed(1)}%"></i><small>${l}</small></button>`; }).join('');
  } else {
    const n = B.diffDays(m.start, m.next), T = Array.from({ length: n }, (_, i) => { const d = B.addDays(m.start, i); return { d, v: Math.max(0, val({ start: d, next: B.addDays(d, 1) })) }; });
    max = Math.max(1, ...T.map(t => t.v)) * 1.05;
    bar = T.map(({ d, v }, i) => `<button data-act="anj" data-j="${d}" class="${d > today() ? 'futur' : ''}" aria-pressed="${an.j === d}" aria-label="${dLong(d)}${cache() ? '' : ` : ${eu(v, true)}`}"><i style="height:${(v / max * 100).toFixed(1)}%"></i><small>${i === 0 || (i + 1) % 5 === 0 ? i + 1 : ''}</small></button>`).join('');
  }
  const jour = !parMois && an.j >= m.start && an.j < m.next ? B.notees(OPS, { start: an.j, next: B.addDays(an.j, 1) }, k) : null;
  return `<div class="tabs2 mini"><button data-act="ang" data-v="jour" aria-pressed="${!parMois}">Par jour</button><button data-act="ang" data-v="mois" aria-pressed="${parMois}">Par mois</button></div>
<div class="angr ${parMois ? '' : 'jours'}">${bar}${ligne ? `<span class="anl"><em style="bottom:${(ligne / max * 100).toFixed(1)}%"></em></span>` : ''}</div>
${ligne ? `<p class="soft small anleg"><i></i>${k ? 'Votre budget' : `Votre quotidien prévu en ${nomMois(m.start)}`} : ${money(ligne, '', true)}</p>` : ''}
${parMois && L.length === 1 ? '<p class="soft small">Votre premier mois. Les suivants viendront se ranger à côté.</p>' : ''}
${jour ? `<div class="anjour"><p><b>${cap(dLong(an.j))}</b>${jour.length ? ` : ${money(jour.reduce((x, o) => x + B.valDep(o), 0))}` : ''}</p>${jour.length ? jour.map(opRow).join('') : '<p class="soft small">Aucune dépense notée ce jour-là.</p>'}</div>` : parMois ? '' : '<p class="soft small">Touchez un jour pour voir ce que vous avez payé.</p>'}`;
}
function anPourquoi(k, m) {
  const av = B.periodeAvant(m, today(), debutSuivi());
  if (!av) return '<p class="soft">La comparaison viendra avec un deuxième mois complet.</p>';
  const w = B.pourquoi(OPS, k, m, av), nm = nomMois(av.start), ref = av.entier ? `en ${nm}` : `en ${nm} à la même date`;
  if (!w.avant && !w.na) return `<p>Rien de noté ${ref}.</p>`;
  const t = w.sens === 'pareil' ? `Presque autant qu'${ref}.`
    : `<b>${money(Math.abs(w.ecart), '', true)} de ${w.sens}</b> qu'${ref}${w.cause === 'grosse' ? `, surtout à cause d'une dépense de ${money(B.valDep(w.op), '', true)} le ${dShort(w.op.date)}${w.op.note ? ` (${esc(w.op.note)})` : ''}` : w.cause === 'nombre' ? `, surtout parce que vous avez payé ${w.nb > w.na ? 'plus' : 'moins'} souvent` : w.cause === 'prix' ? `, surtout parce que chaque dépense a été ${w.mb > w.ma ? 'plus grosse' : 'plus petite'}` : ''}.`;
  const D = w.ma && w.sens !== 'pareil' ? `<dl class="calc"><div><dt>Nombre de dépenses<small>${w.na} ${ref}, ${w.nb} cette fois</small></dt><dd>${mSigne(w.parNombre)}</dd></div><div><dt>Montant de chacune<small>${money(w.ma, '', true)} en moyenne, puis ${money(w.mb, '', true)}</small></dt><dd>${mSigne(w.parPrix)}</dd></div><div><dt><b>Écart</b></dt><dd>${mSigne(w.ecart)}</dd></div></dl>` : '';
  return `<p>${t}</p>${D}`;
}
function anFaits(m) {
  const f = B.faitsDuMois(OPS, m, { today: today(), depuis: debutSuivi(), exc: estExc }), P = [], lst = L => et(L.map(x => `${anLbl(x.k).toLowerCase()} (${mSigne(x.d)})`));
  if (f.premier) P.push(['🏆', `Votre plus gros poste : <b>${anLbl(f.premier.k).toLowerCase()}</b>, ${f.premier.part} % de ce que vous avez noté.`]);
  if (f.grosse) P.push(['💥', `Votre plus grosse dépense : <b>${money(B.valDep(f.grosse), '', true)}</b> le ${dShort(f.grosse.date)}, ${anLbl(f.grosse.categorie).toLowerCase()}${f.grosse.note ? ` (${esc(f.grosse.note)})` : ''}.`]);
  if (f.av && f.avN) {
    const nm = nomMois(f.av.start), ref = f.av.entier ? `en ${nm}` : `en ${nm} à la même date`;
    P.push(['⚖️', Math.abs(f.ecart) < 1000 ? `Presque autant qu'${ref}.` : `<b>${money(Math.abs(f.ecart), '', true)} de ${f.ecart > 0 ? 'plus' : 'moins'}</b> qu'${ref}${f.hors.length ? ', dépenses exceptionnelles mises à part' : ''}.`]);
    if (f.hausses.length) P.push(['📈', `En hausse : ${lst(f.hausses)}.`]);
    if (f.baisses.length) P.push(['📉', `En baisse : ${lst(f.baisses)}.`]);
  }
  if (f.jour) P.push(['📅', `Le <b>${JOURS[f.jour.j]}</b> pèse lourd : ${f.jour.part} % de vos dépenses tombent ce jour-là.`]);
  if (f.hors.length) P.push(['⚡', `Exceptionnel : ${et(f.hors.map(x => `${anLbl(x.k).toLowerCase()} (${money(x.v, '', true)})`))}.`]);
  if (f.n && f.sansDepense) P.push(['🍃', `${f.sansDepense} jour${f.sansDepense > 1 ? 's' : ''} sans dépense notée.`]);
  return P.map(([i, t]) => `<li><span aria-hidden="true">${i}</span><span>${t}</span></li>`).join('');
}
function anView() {
  const { L, m } = anMois();
  if (!m) return `<section class="card"><p class="soft">Votre suivi démarre le 1er ${nomMois(debutSuivi())}. Vos dépenses apparaîtront ici en images.</p></section>`;
  const i = L.indexOf(m), k = an.k, cours = m.start === curMois().start, P = B.parPoste(OPS, m), tot = P.reduce((x, p) => x + p.v, 0), bc = F.reglages.budgetsCat || {};
  const nav = `<div class="annav"><button class="iconbtn" data-act="anm" data-m="${L[i + 1]?.start || ''}" ${L[i + 1] ? '' : 'disabled'} aria-label="Mois précédent">‹</button><b>${cap(nomMois(m.start, true))}${cours ? '<small>en cours</small>' : ''}</b><button class="iconbtn" data-act="anm" data-m="${i ? L[i - 1].start : ''}" ${i ? '' : 'disabled'} aria-label="Mois suivant">›</button></div>`;
  if (k) {
    const x = P.find(p => p.k === k) || { v: 0, n: 0 }, ops = [...B.notees(OPS, m, k)].sort((a, b) => Math.abs(B.valDep(b)) - Math.abs(B.valDep(a))), vus = an.tout ? ops : ops.slice(0, 5);
    return `<button class="backlink" data-act="ank" data-k="">‹ Toutes mes dépenses</button>${nav}
<section class="card"><h3>${posteIc(k)} ${anLbl(k)}</h3><p class="antot">${money(Math.max(0, x.v), '', true)}</p><p class="soft small">${x.n ? `${fois(x.n)}${x.v > 0 ? `, ${money(x.v / x.n, '', true)} en moyenne` : ''}` : 'Rien de noté ce mois-ci'}</p>${anGraphe(L, m)}</section>
<section class="card"><h3>Ce qui a changé</h3>${anPourquoi(k, m)}</section>
${ops.length ? `<section class="card"><h3>${ops.length > 5 && !an.tout ? 'Les plus grosses dépenses' : 'Vos dépenses'}</h3>${vus.map(opRow).join('')}${ops.length > 5 ? `<button class="link" data-act="antout">${an.tout ? 'Réduire' : `Voir les ${ops.length}`}</button>` : ''}</section>` : ''}`;
  }
  const b = cours ? calc() : bilanMois(m), e = epBilan(m), Z = points()[m.start] || {}, mx = Math.max(1, ...P.map(p => Math.max(p.v, bc[p.k] || 0)));
  const faits = anFaits(m);
  return `${nav}
<section class="card"><h3>Votre quotidien</h3><p class="antot">${money(tot, '', true)}</p><p class="soft small">${fois(B.notees(OPS, m).filter(o => o.sens === 'sortie').length)} notée${B.notees(OPS, m).filter(o => o.sens === 'sortie').length > 1 ? 's' : ''}, sans les prélèvements</p>${anGraphe(L, m)}</section>
${faits ? `<section class="card"><h3>Ce que vous avez fait</h3><ul class="anf">${faits}</ul></section>` : ''}
<section class="card"><h3>Où est parti votre argent</h3>${P.length ? `<p class="soft small">Touchez une ligne pour comprendre ce qui a changé.${P.some(p => bc[p.k]) ? ' Le trait marque votre budget.' : ''}</p>${P.map(p => `<button class="anp" data-act="ank" data-k="${p.k}"><span class="cic">${posteIc(p.k)}</span><span class="anpc"><span><b>${anLbl(p.k)}</b><b>${money(Math.max(0, p.v), '', true)}</b></span><span class="anb"><i class="${bc[p.k] && p.v > bc[p.k] ? 'trop' : ''}" style="width:${(Math.max(0, p.v) / mx * 100).toFixed(1)}%"></i>${bc[p.k] ? `<em style="left:${Math.min(99.4, bc[p.k] / mx * 100).toFixed(1)}%"></em>` : ''}</span></span>${I.chev}</button>`).join('')}` : '<p class="soft">Rien de noté ce mois-ci.</p>'}</section>
<section class="card"><h3>Le bilan du mois</h3><dl class="calc"><div><dt>Prélèvements et charges</dt><dd>${money(b.prel, '', true)}</dd></div><div><dt>Quotidien prévu${b.part < 1 ? '<small>mois entamé à l\'inscription</small>' : ''}</dt><dd>${money(b.budget + b.entrees, '', true)}</dd></div><div><dt>Noté${b.epExtra ? '<small>avec l\'épargne en plus</small>' : ''}</dt><dd>${money(b.depenses + b.epExtra, '', true)}</dd></div><div><dt>${b.reste >= 0 ? (cours ? 'Reste' : 'Non dépensé') : 'Dépassement'}</dt><dd class="${b.reste >= 0 ? 'g' : ''}">${money(Math.abs(b.reste), '', true)}</dd></div><div><dt>Épargne et placements${repriseTxt(m, e.fait)}</dt><dd>${e.prevu ? `${money(e.fait, 'g', true)} <small class="soft">/ ${eu(e.prevu, true)}</small>` : 'rien de prévu'}</dd></div>${cours ? '' : `<div><dt>Compte dans le vert</dt><dd>${Z.vert === true ? 'oui' : Z.vert === false ? 'non' : '?'}</dd></div>`}</dl></section>`;
}

function histView() {
  const tabs = `<div class="tabs2"><button data-act="htab" data-v="ops" aria-pressed="${histTab === 'ops'}">Opérations</button><button data-act="htab" data-v="analyse" aria-pressed="${histTab === 'analyse'}">Analyse</button></div>`;
  const back = '<button class="backlink" data-act="go" data-v="home">‹ Aujourd\'hui</button>';
  if (histTab === 'analyse') return an.k ? `${topbar()}<main class="view an">${anView()}</main>${tabbar()}` : `${topbar()}<main class="view an">${back}<h2>Historique</h2>${tabs}${anView()}</main>${tabbar()}`;
  const q = filt.q.trim().toLowerCase();
  const list = OPS.filter(o => o.via !== 'auto' && (!filt.qui || o.auteur === filt.qui) && (filt.env === 'tout' || o.sens === filt.env || (filt.env === 'epargne' && o.categorie === 'placement')) && (!q || (o.note || '').toLowerCase().includes(q) || catLbl(o).label.toLowerCase().includes(q)));
  const byDay = {};
  list.slice(0, 400).forEach(o => (byDay[o.date] = byDay[o.date] || []).push(o));
  const pills = [['tout', 'Tout'], ['sortie', 'Dépenses'], ['entree', 'Rentrées'], ['epargne', 'Épargne']].map(([k, l]) => `<button class="pill" data-act="fenv" data-v="${k}" aria-pressed="${filt.env === k}">${l}</button>`).join('');
  return `${topbar()}<main class="view">${back}<h2>Historique</h2>${tabs}
${impInput('📷 Importer une capture de ma banque', 'impbtn')}<button class="link jlk" data-act="jlist">↩️ Annuler une action récente</button><input class="search" type="search" placeholder="Rechercher une note ou une catégorie" data-f="q" value="${esc(filt.q)}"><div class="pills">${pills}</div>${enCommun() ? `<div class="pills">${[['', 'Tout le monde'], ...F.membres.map(u => [u, nomDe(u)])].map(([k, l]) => `<button class="pill" data-act="fqui" data-v="${k}" aria-pressed="${filt.qui === k}">${esc(l)}</button>`).join('')}</div>` : ''}
${Object.keys(byDay).length ? Object.entries(byDay).map(([d, ops]) => { const tot = ops.reduce((x, o) => x + (o.sens === 'entree' ? o.montant : -o.montant), 0); return `<section class="day"><header><b>${dLong(d)}</b><span>${tot >= 0 ? '+' : '−'}${money(Math.abs(tot))}</span></header>${ops.map(opRow).join('')}</section>`; }).join('') : '<p class="soft nothing">Aucune opération.</p>'}
</main>${tabbar()}`;
}

function escalierView() {
  const M = marches(), mc = marcheCourante(M), bm = besoin(), ep = epargne();
  const fut = [[5, 'Les dettes chères'], [6, 'Les projets'], [7, 'Faire travailler son épargne']];
  return `${topbar()}<main class="view"><h2>Mes progrès</h2><p class="soft">L'escalier Pépite : sept marches, de la fin du mois tendue à l'épargne qui travaille. Une à la fois.</p>
${pepCard()}<section class="card epcard"><div><small>Épargne disponible déclarée</small><b>${money(ep)}</b><small>${bm ? `soit ${nb(Math.floor(ep / bm * 10) / 10)} mois de dépenses essentielles` : ''}</small>${provTotal() ? `<small>+ ${eu(provTotal(), true)} dans vos provisions</small>` : ''}</div><button class="btn ghost sm" data-act="epedit">Mettre à jour</button></section>
<ol class="path">${M.map(m => { const cur = mc && m.k === mc.k, state = m.ok ? 'ok' : cur ? 'cur' : 'next'; const done = m.actions.filter(a => a.done).length;
    return `<li class="mar ${state}"><div class="marh"><span class="num">${m.ok ? I.check : m.n}</span><div><small>Marche ${m.n}</small><h3>${m.titre}</h3></div><span class="cnt">${done} / ${m.actions.length}</span></div>
${cur || m.ok ? `<p class="soft small">${m.but}${m.parEpargne ? ' <b class="g">Acquise grâce à votre épargne.</b>' : ''}</p>${m.obj ? `<div class="gauge" style="--c:var(--grow)"><i style="width:${Math.min(100, m.obj ? Math.round(ep / m.obj * 100) : 0)}%"></i></div><p class="small soft">${money(ep, '', true)} sur ${eu(m.obj, true)}</p>` : ''}
<ul class="acts">${m.actions.map(a => `<li class="${a.done ? 'done' : ''}">${a.done ? `<span class="tick">${I.check}</span>` : a.manual ? `<button class="tickb" data-act="action" data-m="${m.k}" data-a="${a.id}" data-k="${a.manual}" aria-label="Cocher">${''}</button>` : '<span class="tick empty"></span>'}<span>${a.t}${a.prog && !a.done ? ` <small class="soft">(${a.prog})</small>` : ''}${!a.done && a.manual && a.manual !== 'check' ? ` <button class="link" data-act="action" data-m="${m.k}" data-a="${a.id}" data-k="${a.manual}">${a.manual === 'fiche' ? 'Lire' : a.manual === 'mois' ? 'Choisir' : a.manual === 'chvir' ? 'C\'est fait' : 'Ouvrir'}</button>` : ''}${!a.done && a.manual === 'check' ? ` <button class="link" data-act="action" data-m="${m.n}" data-a="${a.id}" data-k="check">C'est fait</button>` : ''}</span></li>`).join('')}</ul>` : `<p class="soft small">${m.but}</p>`}</li>`; }).join('')}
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

/* ---------- notifications : peu, utiles, jamais anxiogènes ---------- */
// Le téléphone prépare lui-même les messages des 40 prochains jours (notifs/{uid}) ; la tâche planifiée se contente de les
// envoyer à l'heure dite, sans jamais lire le contenu des foyers. Au plus une notification par jour, jamais la nuit.
const NREF = () => doc(db, 'notifs', user.uid);
const NPREFS = { echeances: true, point: true, rappel: true };
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const b64u = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function devId(endpoint) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint)); return [...new Uint8Array(h)].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join(''); }
async function checkPush() {
  pushState = pushState || 'off';
  // Préférences lues dans tous les cas : un autre téléphone abonné profite du planning préparé ici.
  try { const d = await getDoc(NREF()); NP = d.exists() ? d.data() : {}; } catch (e) { NP = {}; }
  if (!pushSupported()) pushState = isIOS && !standalone() ? 'ios-install' : 'unsupported';
  else if (Notification.permission === 'denied') pushState = 'denied';
  else try { const r = await navigator.serviceWorker.ready, sub = await r.pushManager.getSubscription(); pushState = sub ? 'on' : 'off'; } catch (e) { pushState = 'unsupported'; }
  render();
}
async function pushOn() {
  if (pushBusy) return;
  const permP = Notification.requestPermission(); pushBusy = true; render();
  try {
    const perm = await permP;
    if (perm !== 'granted') { pushState = perm === 'denied' ? 'denied' : 'off'; return; }
    const cfg = await getDoc(doc(db, 'config', 'push')), pub = cfg.exists() && cfg.data().publicKey;
    if (!pub) { flash('Les notifications ne sont pas encore prêtes', 'Réessayez un peu plus tard.'); return; }
    const r = await navigator.serviceWorker.ready, sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(pub) }), j = sub.toJSON();
    await setDoc(doc(db, 'notifs', user.uid, 'appareils', await devId(j.endpoint)), { endpoint: j.endpoint, keys: j.keys, d: today(), ua: /Android/i.test(UA) ? 'Android' : isIOS ? 'iPhone' : 'Ordinateur' });
    NP = { ...(NP || {}), prefs: { ...NPREFS, ...((NP || {}).prefs || {}), on: true } };
    await setDoc(NREF(), { prefs: NP.prefs }, { merge: true });
    npSig = ''; planNotifs(); pushState = 'on'; usage('notifOn');
    flash('Notifications activées', 'Au plus une par jour, et seulement quand c\'est utile.');
  } catch (e) { console.error(e); flash('Activation impossible pour le moment', 'Vérifiez la connexion, puis réessayez.'); }
  finally { pushBusy = false; render(); }
}
async function pushOff() {
  if (pushBusy) return; pushBusy = true; render();
  try {
    const r = await navigator.serviceWorker.ready, sub = await r.pushManager.getSubscription();
    if (sub) { await deleteDoc(doc(db, 'notifs', user.uid, 'appareils', await devId(sub.endpoint))).catch(() => {}); await sub.unsubscribe(); }
    pushState = 'off'; flash('Notifications coupées sur ce téléphone');
  } catch (e) { flash('Désactivation impossible pour le moment'); }
  finally { pushBusy = false; render(); }
}
// Les messages à venir pour l'espace ouvert : échéances trimestrielles ou annuelles (3 jours avant), échéances à cocher
// (2 jours avant), mois chargé à choisir (le 20 du mois d'avant), point du mois (le 1er) avec la bonne nouvelle d'un mois sans charge.
function notifsAVenir() {
  const t = today(), fin = B.addDays(t, 40), now = Date.now(), L = [];
  const at = (k, h, mi = 0) => { const d = B.parse(k); d.setHours(h, mi, 0, 0); return d.getTime(); };
  const add = (id, k, h, mi, kind, title, body, url = './') => { const ms = at(k, h, mi); if (ms > now) L.push({ id: `${id}-${fid().slice(0, 6)}`, at: ms, kind, title, body, url }); };
  const parJour = {};
  for (const r of RECS) {
    if (r.sens !== 'sortie' || r.actif === false || B.estEpargne(r)) continue;
    const bloc = enBloc(r), avant = bloc ? 3 : r.manuel ? 2 : 0; if (!avant) continue;
    for (const d of B.occurrences(r, t, fin)) { const k = B.addDays(d, -avant); (parJour[k] = parJour[k] || []).push({ r, d, avant }); }
  }
  for (const [k, X] of Object.entries(parJour)) {
    const noms = et(X.map(x => `${x.r.libelle} (${eu(x.r.montant, true)}, le ${jo(x.d)})`)), coche = X.some(x => x.r.manuel), dans = X[0].avant === 3 ? 'Dans 3 jours' : 'Dans 2 jours';
    add(`ech-${k}`, k, 18, 0, 'echeances', `${dans} : ${X.length > 1 ? `${X.length} échéances` : X[0].r.libelle}`, `${noms}. C'est prévu dans votre plan : rien à faire${coche ? ', sauf la valider une fois payée' : ', juste à le savoir'}.`);
  }
  // Avances : un rappel discret 30 jours après la plus ancienne, si elle est toujours attendue.
  for (const o of avOuvertes()) add(`av-${o.id}`, B.addDays(o.date, 30), 18, 30, 'echeances', o.avance !== AV_ANON ? `${o.avance} vous doit encore ${eu(avReste(o), true)}` : `Avance toujours attendue : ${eu(avReste(o), true)}`, `${avTitre(o)}, du ${dShort(o.date)}. Une fois remboursée, touchez « Remboursé » dans l'appli.`);
  // Charges de la provision, 3 jours avant : elle les paie, il suffira de valider.
  const P = provCh();
  if (P) for (const x of chEntre(t, fin, P)) if (!x.paye) add(`chg-${x.c.id}-${x.d}`, B.addDays(x.d, -3), 18, 0, 'echeances', `Dans 3 jours : ${x.c.l}`, `${x.c.l} (${eu(x.c.m, true)}, le ${jo(x.d)}) sera payée par votre provision pour charges. Validez-la dans l'appli quand elle passe, même en avance.`);
  // Mois chargé : un seul rappel, le 20 du mois d'avant, tant que rien n'est choisi.
  const nx = B.moisSuivant(B.debutMois(t)), mc = moisCharge(moisDe(nx));
  if (mc && !lissages()[nx]) add(`mc-${nx}`, B.addDays(B.debutMois(t), 19), 18, 0, 'echeances', `${cap(nomMois(nx))} sera chargé`, `${nomsTombe(blocMois(moisDe(nx)).tombe).replace(/« |»/g, '')} ${blocMois(moisDe(nx)).tombe.length > 1 ? 'tombent' : 'tombe'} en ${nomMois(nx)}. Trois façons de l'absorber en douceur vous attendent dans l'appli.`);
  // Point du mois, le 1er au matin, avec une bonne nouvelle quand il y en a une.
  const X = blocMois(moisDe(nx)), libre = X.bloc.length && !X.tombe.length;
  add(`pt-${nx}`, nx, 9, 30, 'point', `Le point de ${nomMois(B.debutMois(t))} est prêt`, `Deux minutes pour voir ce qui a marché et décider de la suite.${libre ? ` Et bonne nouvelle : pas de charge trimestrielle en ${nomMois(nx)}, votre quotidien respire.` : ''}`, './?n=point');
  return L.sort((x, y) => x.at - y.at);
}
// Écrit le planning (au plus une fois toutes les quelques secondes, et seulement s'il a changé).
function planNotifs() {
  if (!user || !F || !opsOk || !recsOk || !(NP && NP.prefs && NP.prefs.on)) return;
  clearTimeout(npT);
  npT = setTimeout(() => {
    try {
      const items = notifsAVenir(), lastNote = [...OPS.filter(o => o.sens === 'sortie' && B.estNotee(o)).map(o => o.date), ...(F.jours0 || [])].sort().pop() || null;
      const sig = JSON.stringify([fid(), items.map(i => [i.id, i.at, i.body]), lastNote]); if (sig === npSig) return; npSig = sig;
      setDoc(NREF(), { plans: { [fid()]: items }, lastNote, maj: Date.now() }, { merge: true }).catch(e => console.error(e));
    } catch (e) { console.error(e); }
  }, 1500);
}
function notifsSheet() {
  const p = { ...NPREFS, ...((NP && NP.prefs) || {}) }, on = pushState === 'on';
  const tog = (k, t, s) => `<div class="item sw"><span><b>${t}</b><small>${s}</small></span><button class="tog" data-act="npref" data-k="${k}" aria-pressed="${p[k] !== false}" ${on ? '' : 'disabled'}><i></i></button></div>`;
  const etat = pushState === 'ios-install' ? '<p class="warn small">Sur iPhone, installez d\'abord l\'appli sur l\'écran d\'accueil (Partager, puis « Sur l\'écran d\'accueil »), et ouvrez-la depuis son icône.</p>'
    : pushState === 'unsupported' ? '<p class="warn small">Ce navigateur ne permet pas les notifications. Ouvrez l\'appli installée sur votre téléphone.</p>'
    : pushState === 'denied' ? '<p class="warn small">Les notifications sont bloquées pour Pépite dans les réglages du téléphone. Autorisez-les, puis revenez ici.</p>' : '';
  return simpleSheet('Notifications', `<p class="soft small">Peu, et seulement quand c'est utile : jamais plus d'une par jour, jamais la nuit.</p>${etat}
<div class="item sw"><span><b>Sur ce téléphone</b><small>${on ? 'Activées' : 'Coupées'}</small></span><button class="tog" data-act="${on ? 'pushoff' : 'pushon'}" aria-pressed="${on}" ${pushBusy || ['ios-install', 'unsupported', 'denied'].includes(pushState) ? 'disabled' : ''}><i></i></button></div>
<h4>Ce que vous recevez</h4>
${tog('echeances', 'Échéances à venir', 'Une charge trimestrielle ou annuelle 3 jours avant, une charge à cocher 2 jours avant, un mois chargé à anticiper.')}
${tog('point', 'Point du mois et bonnes nouvelles', 'Le 1er au matin.')}
${tog('rappel', 'Petit rappel de saisie', 'Si rien n\'a été noté depuis 3 jours, le soir, au plus une fois par semaine.')}`, '');
}

/* ---------- tableau de bord d'usage (réservé au créateur) ---------- */
// Le créateur ne lit jamais le contenu des foyers : seulement les mesures d'usage hebdomadaires (foyers/{id}/usage/{semaine}) et les avis.
const isAdmin = () => !!(user && user.email && user.email.toLowerCase() === ADMIN.toLowerCase());
async function loadAdmin() {
  if (!isAdmin()) return;
  adminErr = ''; adminData = null; render();
  try {
    const [us, av] = await Promise.all([getDocs(collectionGroup(db, 'usage')), getDocs(collection(db, 'avis')).catch(() => null)]);
    const esp = {};
    us.forEach(d => { const f = d.ref.parent.parent; if (!f || f.parent.id !== 'foyers') return; (esp[f.id] = esp[f.id] || {})[d.id] = d.data(); });
    const avis = []; if (av) av.forEach(d => { const x = d.data(); if (x.app === 'budget') avis.push(x); }); avis.sort((x, y) => (y.date || 0) - (x.date || 0));
    adminData = { at: Date.now(), esp, avis };
  } catch (e) { console.error(e); adminErr = 'Lecture impossible : vérifiez que les règles Firestore publiées sont les dernières.'; }
  render();
}
function adminStats() {
  const mien = new Set([user.uid, user.uid + '_perso', ...ESPACES.map(e => e.id)]), t = today(), il = n => B.addDays(t, -n);
  const P = (x, n) => n ? `${Math.round(100 * x / n)} %` : '–';
  const rows = Object.entries(adminData.esp).filter(([id]) => !mien.has(id)).map(([id, W]) => {
    const sem = Object.values(W), jours = [...new Set(sem.flatMap(s => s.jours || []))].sort(), som = k => sem.reduce((x, s) => x + (s[k] || 0), 0);
    const der = Object.keys(W).sort().map(k => W[k]).filter(s => s.v).pop() || {};
    return { id, jours, first: jours[0] || '', last: jours.at(-1) || '', semaines: Object.keys(W).filter(k => (W[k].jours || []).length), actSem: sem.filter(s => (s.jours || []).length).length,
      ouv: som('ouvertures'), sai: som('saisies'), cap: som('captures'), capS: som('capture'), rac: som('raccourci'), zero: som('zero'), cagV: som('cagVu'), cagC: som('cagClic'),
      v: der.v || '', inst: sem.some(s => s.inst), m: Math.max(1, ...sem.map(s => s.m || 1)), perso: id.endsWith('_perso') };
  }).filter(r => r.jours.length);
  const n = rows.length, D = (x, y) => (B.parse(y) - B.parse(x)) / 864e5;
  const old7 = rows.filter(r => r.first <= il(7)), old28 = rows.filter(r => r.first <= il(28));
  const semaines = Array.from({ length: 8 }, (_, i) => { const k = weekKey(B.addDays(t, -7 * (7 - i))); return { k, label: k.slice(5), v: rows.filter(r => r.semaines.includes(k)).length }; });
  const actives = rows.filter(r => r.actSem), jSem = actives.length ? actives.reduce((x, r) => x + r.jours.length / r.actSem, 0) / actives.length : 0, sSem = actives.length ? actives.reduce((x, r) => x + r.sai / r.actSem, 0) / actives.length : 0;
  const vers = Object.entries(rows.reduce((m, r) => (r.v && (m[r.v] = (m[r.v] || 0) + 1), m), {})).sort((x, y) => y[0].localeCompare(x[0], 'fr', { numeric: true }));
  return { rows, n, act7: rows.filter(r => r.last > il(7)).length, act30: rows.filter(r => r.last > il(30)).length, new7: rows.filter(r => r.first > il(7)).length, new30: rows.filter(r => r.first > il(30)).length,
    ret1: P(old7.filter(r => D(r.first, r.last) >= 7).length, old7.length), ret4: P(old28.filter(r => D(r.first, r.last) >= 28).length, old28.length), old7: old7.length, old28: old28.length,
    inst: P(rows.filter(r => r.inst).length, n), communs: rows.filter(r => r.m > 1).length, persos: rows.filter(r => r.perso).length,
    habit: P(actives.filter(r => r.jours.length / r.actSem >= 3).length, actives.length), jSem: nb(Math.round(jSem * 10) / 10), sSem: nb(Math.round(sSem * 10) / 10),
    capt: P(rows.filter(r => r.cap).length, n), part: P(rows.reduce((x, r) => x + r.capS, 0), rows.reduce((x, r) => x + r.sai, 0)), rac: P(rows.filter(r => r.rac).length, n), zero: P(rows.filter(r => r.zero).length, n), semaines, vers };
}
function adminView() {
  const head = `${topbar()}<main class="view"><button class="backlink" data-act="go" data-v="reglages">‹ Réglages</button><h2>Tableau de bord d'usage</h2>`;
  if (!isAdmin()) return head + '<p>Accès réservé.</p></main>' + tabbar();
  if (adminErr) return head + `<p class="warn">${esc(adminErr)}</p><div class="row"><button class="btn sm" data-act="adminreload">Réessayer</button></div></main>${tabbar()}`;
  if (!adminData) return head + `<p class="soft">Chargement des mesures…</p></main>${tabbar()}`;
  const s = adminStats(), max = Math.max(1, ...s.semaines.map(w => w.v)), line = (l, v) => `<li><span>${l}</span><b>${v}</b></li>`;
  const kpi = (v, l, sub) => `<div class="kpi"><b>${v}</b><span>${l}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
  return head + `<p class="soft small">Tous les espaces, hors les vôtres, qui n'ont pas coupé les statistiques. Mis à jour à ${new Date(adminData.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}. <button class="link" data-act="adminreload">Actualiser</button></p>
<div class="kpis">${kpi(s.n, 'espaces suivis', `+${s.new7} en 7 j · +${s.new30} en 30 j`)}${kpi(s.act7, 'actifs cette semaine', `${s.act30} sur 30 jours`)}${kpi(s.ret4, 'encore là après 4 semaines', `sur ${s.old28} espace${s.old28 > 1 ? 's' : ''} assez ancien${s.old28 > 1 ? 's' : ''}`)}${kpi(s.inst, 'ont installé l\'appli', '')}</div>
<section class="card"><h3>Espaces actifs par semaine</h3><div class="wkbars">${s.semaines.map(w => `<div><i style="height:${Math.round(100 * w.v / max)}%"></i><b>${w.v}</b><small>${w.label}</small></div>`).join('')}</div></section>
<section class="card"><h3>Rétention</h3><ul class="kv">${line('Encore actifs après 1 semaine', `${s.ret1} <small class="soft">(${s.old7})</small>`)}${line('Encore actifs après 4 semaines', `${s.ret4} <small class="soft">(${s.old28})</small>`)}${line('Ouvrent l\'appli 3 jours par semaine ou plus', s.habit)}</ul></section>
<section class="card"><h3>Ce qui est utilisé</h3><ul class="kv">${line('Jours d\'ouverture par semaine active', s.jSem)}${line('Saisies par semaine active', s.sSem)}${line('Invitation Pépite Cagnotte : vue / ouverte', `${s.rows.filter(r => r.cagV).length} / ${s.rows.filter(r => r.cagC).length}`)}${line('Ont importé une capture bancaire', s.capt)}${line('· part des saisies venues d\'une capture', s.part)}${line('Ont utilisé le raccourci « Ajouter »', s.rac)}${line('Ont déclaré une journée sans dépense', s.zero)}${line('Foyers communs (deux comptes ou plus)', s.communs)}${line('Espaces perso', s.persos)}</ul></section>
<section class="card"><h3>Espaces (pseudonymes)</h3><ul class="kv">${s.rows.sort((x, y) => y.last.localeCompare(x.last)).slice(0, 30).map(r => line(`${r.perso ? '🔒' : r.m > 1 ? '👥' : '👤'} ${r.id.slice(0, 5)} <small class="soft">depuis le ${fmtD(r.first)}${r.inst ? ' · installée' : ''}${r.v ? ` · ${esc(r.v)}` : ''}</small>`, `${r.jours.length} j · ${r.sai} saisie${r.sai > 1 ? 's' : ''} · vu le ${fmtD(r.last)}`)).join('') || '<li><span class="soft">Aucun espace pour l\'instant.</span></li>'}</ul></section>
<section class="card"><h3>Versions utilisées</h3><ul class="kv">${s.vers.map(([v, k]) => line(esc(v), k)).join('') || '<li><span class="soft">Pas encore de donnée : les versions sont mesurées depuis la v2.33.</span></li>'}</ul></section>
<section class="card"><h3>Avis (${adminData.avis.length})</h3>${adminData.avis.length ? `<ul class="avislist">${adminData.avis.slice(0, 40).map(x => `<li><small class="soft">${fmtD(new Date(x.date).toISOString().slice(0, 10))} · ${esc(x.v || '')}</small><p>${esc(x.text)}</p></li>`).join('')}</ul>` : '<p class="soft small">Aucun avis pour l\'instant.</p>'}</section>
<section class="card"><h3>Comment lire ces chiffres</h3><p class="small">Le chiffre qui compte le plus est la rétention à 4 semaines : au-delà de 40 %, l'habitude est prise. Pour une appli de budget, ouvrir l'appli 3 jours par semaine est le signe d'un suivi réel ; en dessous, la promesse ne tient pas au quotidien. Un espace = un foyer commun ou un espace perso : une même personne peut en avoir deux. Les personnes qui ont coupé les statistiques n'apparaissent pas.</p></section>
</main>${tabbar()}`;
}
function reglagesView() {
  const R = F.reglages;
  const it = (act, t, s) => `<button class="item" data-act="${act}"><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span>${I.chev}</button>`;
  return `${topbar()}<main class="view"><h2>Réglages</h2>
<p class="soft small">Vos revenus, prélèvements, budgets et objectif d'épargne se règlent dans <button class="link" data-act="go" data-v="plan">Mon plan</button>.</p>
<h4>Mon budget</h4>
${it('foyer', 'Foyer commun', enCommun() ? F.membres.map(u => esc(nomDe(u))).join(', ') : 'À deux, chacun son compte : partager un foyer')}
${it('tickets', 'Titres-restaurant', ticketsOn() ? `${eu(F.reglages.tickets, true)} par mois` : 'Si votre employeur vous en donne')}
${it('notifs', 'Notifications', pushState === 'on' ? 'Activées sur ce téléphone' : 'Échéances à venir, point du mois : à activer')}
${it('mois', 'Taille de mon coussin', `${R.moisCoussin || 3} mois de dépenses essentielles`)}
<h4>Sur ce téléphone</h4>
<div class="item sw"><span><b>Mode discret</b><small>Montants floutés jusqu'au toucher</small></span><button class="tog" data-act="discret" aria-pressed="${discret}"><i></i></button></div>
<div class="item sw"><span><b>Thème sombre</b></span><button class="tog" data-act="theme" aria-pressed="${theme === 'dark'}"><i></i></button></div>
${it('pin', pinHash ? 'Code d\'accès activé' : 'Code d\'accès', pinHash ? 'Toucher pour le retirer' : 'Protéger l\'appli par un code à 4 chiffres')}
<h4>Mes données</h4>
${it('anvoir', 'Où part mon argent ?', 'Vos dépenses en images, et ce qui a changé')}
${it('guidego', 'Comment ça marche ?', 'La visite guidée en sept écrans')}
${it('avis', 'Donner mon avis', 'Une idée, un bug, une remarque')}
${it('cpt', 'Comparer avec mon compte', 'Votre solde du jour face à ce que prévoit Pépite')}
${it('jlist', 'Mes dernières actions', 'Voir et annuler ce qui vient d\'être fait')}
${it('csv', 'Exporter mon historique', 'Tableau CSV pour Excel ou Google Sheets')}
<div class="item sw"><span><b>Statistiques d'usage</b><small>Anonymes, pour améliorer l'appli</small></span><button class="tog" data-act="stats" aria-pressed="${!F.statsOff}"><i></i></button></div>
${CAG ? '' : it('cagnotte', 'Pépite Cagnotte, pour vos enfants', 'L\'argent de poche qui apprend à épargner, dès 3 ans')}
<button class="item" data-act="apropos"><span class="aboutic"><img src="img/matthieu.jpg" alt="" width="40" height="40"></span><span><b>Qui a créé Pépite ?</b><small>L'histoire de l'appli</small></span>${I.chev}</button>
${it('privacy', 'Confidentialité', '')}
<button class="item danger" data-act="wipe"><span><b>${arm === 'wipe' ? 'Touchez encore pour tout effacer' : 'Supprimer mes données Pépite Épargne'}</b><small>${arm === 'wipe' ? 'Définitif : opérations, réglages, escalier' : 'Votre compte reste utilisable pour l\'appli enfants'}</small></span></button>
<h4>Compte</h4>
<div class="item"><span><b>${esc(user.email)}</b><small>Même compte que l'appli enfants C'est Pépite</small></span></div>
<div class="row"><button class="btn ghost full" data-act="logout">Se déconnecter</button></div>
${isAdmin() ? it('admin', 'Tableau de bord d\'usage', 'Réservé au créateur') : ''}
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
<div class="footlinks"><button class="link" data-act="apropos">Qui a créé Pépite ?</button><button class="link" data-act="privacy">Confidentialité</button></div></main>`;
}

function obView() {
  const s = ob.step, { rev, fixes } = obNums();
  const head = (t, p) => `<div class="obh">${MASCOT('clin-doeil', 'ob', 'point', 'wide')}<div><small>${s < 3 ? (commun() ? 'Mon espace perso' : 'Mon foyer') : s === 3 ? 'Mon épargne' : 'Mon plan'} · étape ${s + 1} sur 6</small><h2>${t}</h2><p class="soft">${p}</p></div></div><div class="dots">${[0, 1, 2, 3, 4, 5].map(i => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</div>`;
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
<div class="card chlist"><h3>Ce qui ne tombe pas tous les mois</h3><p class="soft small">Taxe foncière, charges de copropriété, assurance payée à l'année… Pépite calcule la part à mettre de côté chaque mois : votre quotidien ne verra plus jamais le choc.</p>
${(ob.nm || []).map((x, i) => `<div class="ch on xtra"><div class="xh"><input data-f="ob.nm.${i}.l" value="${esc(x.l)}" placeholder="Nom (ex. taxe foncière)" maxlength="60"><button class="iconbtn" data-act="obnmdel" data-i="${i}" aria-label="Retirer">✕</button></div><div class="chr">${amt(`nm.${i}.m`, x.m)}<select data-f="ob.nm.${i}.f"><option value="trimestrielle" ${x.f !== 'annuelle' ? 'selected' : ''}>tous les 3 mois</option><option value="annuelle" ${x.f === 'annuelle' ? 'selected' : ''}>une fois par an</option></select></div><div class="chr"><label class="sm">prochain paiement en<select data-f="ob.nm.${i}.mo">${MOISL.map((n, k) => `<option value="${k + 1}" ${String(k + 1) === String(x.mo) ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="sm">le<select data-f="ob.nm.${i}.j">${Array.from({ length: 31 }, (_, d) => `<option ${String(d + 1) === String(x.j) ? 'selected' : ''}>${d + 1}</option>`).join('')}</select></label></div></div>`).join('')}
<div class="pills">${[['Taxe foncière', 'annuelle', 10, 'impots'], ['Charges de copropriété', 'trimestrielle', 1, 'logement'], ['Assurance à l\'année', 'annuelle', 1, 'assurances'], ['Autre', 'trimestrielle', 1, 'divers']].map(([l, f, mo, c]) => `<button class="pill" data-act="obnmadd" data-l="${esc(l === 'Autre' ? '' : l)}" data-f="${f}" data-mo="${mo}" data-c="${c}">+ ${l}</button>`).join('')}</div>
${obNmMois() ? `<p class="small"><b>Votre provision pour charges : ${eu(obNmMois(), true)} par mois.</b> Elle passe avant toute épargne : programmez un virement automatique de ce montant vers un livret réservé à ces charges, et payez-les avec le moment venu.</p><label>Déjà de côté pour ces charges${amt('pcInit', ob.pcInit)}</label>` : ''}</div>
${ob.ch.logement?.on ? `<div class="card"><h3>Votre logement</h3><p class="soft small">Pour savoir si ce montant est un loyer ou un crédit : le taux d'endettement en dépend.</p><div class="pills">${LOGEMENTS.map(([k, l]) => `<button class="pill" data-act="oblg" data-v="${k}" aria-pressed="${ob.lg === k}">${l}</button>`).join('')}</div></div>` : ''}
<div class="card chlist"><label class="chk kidsq"><input type="checkbox" data-f="ob.kids" ${ob.kids ? 'checked' : ''}><span><b>J'ai des enfants à charge</b></span></label>${ob.kids ? CHARGES.filter(c => c.kid).map(chLine).join('') + '<p class="soft small">L\'argent de poche apparaîtra dans « À cocher » : vous le cocherez une fois donné.</p>' : ''}
<p class="soft small">Total : ${eu(fixes)} par mois${rev ? `, soit ${Math.round(fixes / rev * 100)} % de vos revenus` : ''}.</p></div>`;
  const dep0 = departDe(today());
  if (s === 5) body = head('C\'est parti', dep0 > today() ? `Votre suivi démarrera le 1er ${nomMois(dep0)} : un mois complet, c'est plus simple. Voici vos prochaines semaines.` : `Votre suivi commence au 1er ${nomMois(dep0)}. Voici vos prochaines semaines.`) + `<div class="card">${calendrierHTML(dep0)}</div>` + `<div class="card"><h4>Les gestes qui comptent</h4><ul class="small trois"><li><b>➕ Notez ce que vous payez vous-même</b>, au fil des jours : courses, plein, resto. Les prélèvements, eux, ne se notent pas.</li><li><b>✅ Cochez ce qui est « à cocher »</b> le jour venu : l'épargne que vous versez vous-même, l'argent de poche.</li><li><b>🏦 Comparez avec votre compte</b> de temps en temps (Réglages) : Pépite repère tout de suite un écart.</li><li><b>✏️ Un montant change ?</b> Modifiez la ligne : Pépite vous demande s'il compte dès ce mois-ci ou le mois prochain.</li></ul></div><div class="card"><h4>Vos budgets, de plus en plus justes</h4><p class="small">Vos montants d'aujourd'hui sont des estimations, et c'est normal. Notez vos dépenses : chaque 1er du mois, Pépite les compare à votre plan et vous propose d'ajuster chaque poste d'après la moyenne de vos derniers mois. Au bout de trois mois, votre budget colle à votre vraie vie.</p></div>` +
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
    body = head('Ce que vous mettez de côté', `Il vous reste ${eu(resteO, true)} par mois. Indiquez ce que vous mettez déjà de côté chaque mois. C'est vous qui choisissez : l'appli ne recommande aucun placement.`) +
      `<div class="card"><p class="small"><b>Trois façons de mettre de côté</b>, que Pépite range à part :</p><ul class="small trois"><li><b>🎯 Les provisions</b> : pour une dépense qui viendra (vacances, voiture, Noël, hausse d'impôts prévue).</li><li><b>💰 L'épargne</b> : disponible à tout moment, sans risque de perte. D'abord la précaution pour les imprévus, puis l'épargne des enfants…</li><li><b>📈 Les placements</b> : pour le long terme (assurance-vie, PEA, immobilier…).</li></ul><p class="soft small">Même versés automatiquement, ces virements restent à vous : ils ne sont pas des charges.</p></div>` +
      (obNmMois() ? `<div class="card"><p class="small"><b>1. Votre provision pour charges : ${eu(obNmMois(), true)} par mois.</b> Elle passe avant toute épargne : elle est déjà retirée de ce qui reste.</p></div>` : '') + `<div class="card chlist">${ob.pl.map((x, i) => `<div class="ch on xtra"><div class="xh"><input data-f="ob.pl.${i}.l" value="${esc(x.l)}" placeholder="Nom (ex. Livret A, PEA)" maxlength="60"><button class="iconbtn" data-act="obpdel" data-i="${i}" aria-label="Retirer">✕</button></div><div class="chr">${amt(`pl.${i}.m`, x.m)}<label class="sm">le<select data-f="ob.pl.${i}.j">${Array.from({ length: 31 }, (_, d) => `<option ${String(d + 1) === String(x.j) ? 'selected' : ''}>${d + 1}</option>`).join('')}</select></label></div><select class="xcat" data-f="ob.pl.${i}.cat">${B.EPARGNE_CATS.map(k => `<option value="${k}" ${x.cat === k ? 'selected' : ''}>${B.CATS[k].ic} ${B.CATS[k].label}</option>`).join('')}</select><label class="chk"><input type="checkbox" data-f="ob.pl.${i}.auto" ${x.auto ? 'checked' : ''}><span>Versé automatiquement (sinon, vous le cocherez chaque mois)</span></label></div>`).join('')}
<div class="pills">${B.EPARGNE_CATS.filter(k => k !== 'epenfants' || ob.kids).map(k => `<button class="pill" data-act="obpadd" data-c="${k}" data-l="${esc(LBL[k])}">+ ${k === 'placement' ? 'Autre' : k === 'provision' ? 'Provision (vacances…)' : LBL[k]}</button>`).join('')}</div>
<p class="soft small">Mis de côté : ${eu(tot, true)} par mois · encore libre : ${eu(resteO - tot, true)}. Rien pour l'instant ? Passez cette étape : le diagnostic vous dira par où commencer.</p></div>
<div class="card"><label>Épargne de précaution déjà disponible${amt('ep', ob.ep)}</label><p class="soft small">Livrets et comptes que vous pourriez utiliser en cas d'imprévu. Un montant global suffit. Sans l'épargne de vos enfants : elle leur appartient.</p></div>`;
  }
  if (s === 4) {
    body = head('Votre diagnostic', 'Voici comment se répartit votre budget, comparé aux repères qu\'utilisent banques et conseillers, et ce qu\'il faudrait travailler en premier.') + obDiagHTML(obAvisData());
  }
  const can = s === 0 ? !!parseEuro(ob.paie) : true;
  return `<main class="view ob">${s === 0 ? installCard() : ''}${body}${ob.err ? `<p class="err">${esc(ob.err)}</p>` : ''}
<div class="row">${s ? '<button class="btn ghost" data-act="obback">Retour</button>' : ''}<button class="btn ${s === 5 ? 'gr' : ''}" data-act="obnext" ${can ? '' : 'disabled'}>${s === 5 ? 'Démarrer' : s === 3 ? 'Voir mon diagnostic' : 'Continuer'}</button></div>
${s === 0 ? `<div class="footlinks"><button class="link" data-act="logout">Changer de compte</button></div>` : ''}</main>`;
}

/* ---------- y arriver : ce que je veux mettre de côté (les lignes du bloc 2), l'écart avec ce qui reste, et où le trouver ---------- */
// Un seul calcul pour le plan, « Y arriver », l'accompagnement et le diagnostic : revenus − prélèvements − budgets du quotidien.
function objCalc() {
  const O = epChoix(); if (!O) return null;
  const bc = F.reglages.budgetsCat || {}, moy = moyennes();
  const quot = VIECATS.reduce((x, k) => x + (bc[k] || 0), 0);
  const b0 = F.reglages.base0 || {}, postes = B.POSTES_BAISSE.filter(cat => bc[cat]).map(cat => ({ cat, base: bc[cat], base0: b0[cat] }));
  const r = B.planObjectif({ objectif: O, rev: B.revenusMensuels(RECS), prel: prelMois() + subMois(), quot, postes });
  // Moins d'un euro d'écart (des centimes) : l'objectif est tenu.
  return { ...r, ...(r.ecart < 100 ? { ecart: 0, manque: 0 } : {}), O, quot, moy, prov: lignesProv().reduce((x, l) => x + B.mensuel(l), 0) };
}
// Mis de côté un mois donné : lignes d'épargne faites, plus l'épargne notée à la main.
const misDeCote = m => epBilan(m).fait + OPS.reduce((x, o) => x + (o.sens === 'epargne' && o.date >= m.start && o.date < m.next ? o.montant : 0), 0);
function objLigne() {
  const c = objCalc(); if (!c) return '';
  return `<button class="pl sub obj${c.ecart ? ' manque' : ''}" data-act="go" data-v="objectif"><span><b>🎯 Mon objectif : ${eu(c.O, true)} par mois</b><small>${c.ecart ? `Il manque ${eu(c.ecart, true)} par mois : voir comment y arriver` : 'Votre plan le permet : il reste à le tenir'}</small></span>${I.chev}</button>`;
}
// Où trouver l'écart : chaque poste du quotidien se baisse librement, jusqu'à zéro. La proposition de Pépite n'est qu'un premier jet.
let objD = null, objT = null;
function objBrouillon(c) {
  const bc = F.reglages.budgetsCat || {}, b0 = F.reglages.base0 || {}, sig = JSON.stringify(bc) + ':' + c.O;
  if (!objD || objD.sig !== sig) objD = { sig, v: Object.fromEntries(VIECATS.filter(k => bc[k] > 0 || b0[k] > 0).map(k => [k, inEuro(bc[k] || 0) || '0'])) };
  const L = Object.entries(objD.v).map(([k, s]) => { const v = parseEuro(s), base = bc[k] || 0; return { k, base, v: v == null ? base : v, ok: v != null }; });
  const trouve = L.reduce((t, x) => t + x.base - x.v, 0);
  const mq = c.ecart - trouve;
  return { L, trouve, manque: mq < 100 ? 0 : mq, change: L.some(x => x.v !== x.base) };
}
function objTrouver(c) {
  const { L, trouve, manque, change } = objBrouillon(c), moy = c.moy || {};
  if (!L.length) return `<section class="card"><h3>Où trouver ${eu(c.ecart, true)}</h3><p class="soft small">Renseignez vos budgets du quotidien dans Mon plan : vous pourrez ensuite les baisser poste par poste.</p></section>`;
  return `<section class="card objt"><h3>Où trouver ${eu(c.ecart, true)}</h3>
<p class="soft small">Baissez les postes de votre choix, jusqu'à zéro pour vous passer d'une dépense un temps (cadeaux, sorties…). Rien ne change tant que vous n'avez pas enregistré.</p>
${c.pistes.length ? `<div class="objprop"><p class="small" style="margin:0 0 6px"><b>La proposition de Pépite :</b> baisser ${et(c.pistes.map(p => `${posteLbl(p.cat).toLowerCase()} de ${eu(p.gain, true)}`))}, soit <b>${eu(c.trouve, true)} par mois</b>${c.manque >= 100 ? `. Il manquerait encore ${eu(c.manque, true)}` : ''}. Pépite baisse en priorité les postes qui ont le plus de marge, sans aller au-delà d'un effort tenable : 10 % pour les courses et les transports, jusqu'à 30 % pour les repas du midi.</p><div class="row"><button class="btn ghost sm" data-act="objprop">Remplir avec cette proposition</button></div></div>` : ''}
${L.map(x => { const C = B.CATS[x.k], mo = moy[x.k], g = x.base - x.v; return `<div class="ppl"><span class="cic">${C.ic}</span><span><b>${posteLbl(x.k)}</b><small>aujourd'hui ${eu(x.base, true)}${(F.reglages.base0 || {})[x.k] > x.base ? ` (habituellement ${eu(F.reglages.base0[x.k], true)})` : ''}${mo != null ? ` · dépensé en moyenne ${eu(mo, true)}` : ''}</small>${!x.ok ? '<small class="warn">Montant non reconnu</small>' : mo != null && x.v < mo * 0.7 ? '<small class="warn">Nettement sous vos dépenses habituelles : à tenir de près.</small>' : ''}${g ? `<small class="${g > 0 ? 'g' : ''}">${g > 0 ? '+' : '−'}${eu(Math.abs(g), true)} par mois</small>` : ''}</span><span class="amt"><input inputmode="decimal" data-f="objd.${x.k}" value="${esc(objD.v[x.k])}" aria-label="Nouveau budget ${esc(posteLbl(x.k))}"><b>€</b></span></div><button class="link small objz" data-act="objzero" data-k="${x.k}">Mettre ${esc(posteLbl(x.k).toLowerCase())} à 0 €</button>`; }).join('')}
<div class="pl total"><span><b>Trouvé dans le quotidien</b></span><span class="iv">${money(trouve, '', true)}</span></div>
${manque ? `<p class="warn small">Il manque encore <b>${eu(manque, true)}</b> par mois. Baissez d'autres postes, revoyez ce qui part tout seul (abonnements, assurances, énergie, téléphone : à comparer et renégocier), ou visez un peu moins pour commencer et montez ensuite.</p>` : `<p class="small"><b>C'est bouclé :</b> avec ces budgets, votre objectif tient${trouve > c.ecart ? `, avec ${eu(trouve - c.ecart, true)} de marge. Ils restent libres dans votre quotidien` : ''}.</p>`}
<div class="row"><button class="btn gr sm" data-act="objsave" ${change ? '' : 'disabled'}>Enregistrer ces budgets</button>${change ? '<button class="btn ghost sm" data-act="objreset">Annuler</button>' : ''}</div>
${manque ? '<div class="row"><button class="btn ghost sm" data-act="recs" data-v="sortie">Revoir ce qui part tout seul</button><button class="btn ghost sm" data-act="go" data-v="plan">Ajuster mon objectif</button></div>' : ''}</section>`;
}
function objView() {
  const back = '<button class="backlink" data-act="go" data-v="plan">‹ Mon plan</button>', c = objCalc();
  if (!c) return `${topbar()}<main class="view">${back}<h2>Y arriver</h2><section class="hero"><div class="say">${MASCOT('clin-doeil', 'hm', 'point')}<p>Votre objectif, c'est ce que vous voulez mettre de côté chaque mois : placements, épargne de précaution et provisions. Ajoutez-les dans Mon plan, Pépite vous dira si c'est tenable et comment y arriver.</p></div><div class="row"><button class="btn" data-act="go" data-v="plan">Aller à Mon plan</button></div></section></main>${tabbar()}`;
  const libre = c.capacite;
  const mois = [...moisComplets(3)].reverse(), cur = moisPasses(1)[0];
  const msg = c.ecart ? `Pour mettre <b>${eu(c.O, true)}</b> de côté chaque mois, il manque <b>${eu(c.ecart, true)}</b>. Vous choisissez ci-dessous les postes à baisser, jusqu'à zéro si vous le décidez.`
    : `Votre plan permet de mettre <b>${eu(c.O, true)}</b> de côté chaque mois. Il reste à le tenir : notez vos dépenses, cochez votre épargne quand elle est faite.`;
  return `${topbar()}<main class="view">${back}<h2>Y arriver</h2>
<section class="hero"><div class="say">${MASCOT(c.ecart ? (c.manque ? 'inquiete' : 'clin-doeil') : 'fiere', 'hm', c.ecart ? 'point' : 'wave')}<p>${msg}</p></div></section>
<section class="card"><h3>Le calcul</h3><dl class="calc"><div><dt>Ce qui rentre</dt><dd class="g">+${money(B.revenusMensuels(RECS), '', true)}</dd></div><div><dt>Ce qui part tout seul</dt><dd>−${money(prelMois(), '', true)}</dd></div><div><dt>Votre quotidien<small>vos budgets, poste par poste</small></dt><dd>−${money(c.quot, '', true)}</dd></div><div class="tot"><dt>Ce qu'il reste</dt><dd class="${libre < 0 ? 'neg' : ''}">${money(libre, '', true)}</dd></div><div><dt>Ce que vous voulez mettre de côté<small>${c.prov ? `dont ${eu(c.prov, true)} de provisions` : 'placements et épargne de précaution'}</small></dt><dd>${money(c.O, '', true)}</dd></div>${c.ecart ? `<div class="tot"><dt>À trouver chaque mois</dt><dd class="neg">${money(c.ecart, '', true)}</dd></div>` : ''}</dl></section>
${c.ecart ? objTrouver(c) : ''}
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


/* ---------- feuilles ---------- */
// Dans le pavé : rattacher la dépense à un anniversaire ou à Noël. Ceux qui approchent sont proposés d'office ;
// les autres (dans un mois, à Noël prochain…) se choisissent dans la liste, pour acheter en avance.
function padCad(p) {
  const T = cadProchains(); if (!T.length) return '';
  const pill = e => `<button class="pill" data-act="padcadq" data-k="${e.k}" aria-pressed="${p.cadQ === e.k}">🎁 Pour ${cadNomEvt(e)}${e.noel ? '' : ` (${dShort(e.d)})`} ?</button>`;
  const sel = T.find(e => e.k === p.cadQ);
  if (sel && !p.cadOpen) return `<div class="pills provp cadq">${pill(sel)}</div>`;
  const proches = cadFenetre().filter(e => T.some(x => x.k === e.k));
  if (p.cadOpen) return `<div class="pills provp cadq">${T.slice(0, 8).map(pill).join('')}</div>`;
  return `<div class="pills provp cadq">${proches.map(pill).join('')}<button class="pill" data-act="padcadopen">🎁 ${proches.length ? 'Un autre anniversaire ou Noël…' : 'Pour un anniversaire ou Noël ?'}</button></div>`;
}
// Options d'une dépense, sous le clavier : une ligne de pastilles courtes (anniversaire, avance, payé avec) ;
// chaque liste ne se déplie que si on la touche, pour garder le montant et le clavier l'un sous l'autre.
function padOpts(p) {
  const T = p.editId || p.cad ? [] : cadProchains(), sel = T.find(e => e.k === p.cadQ), proche = !sel && cadFenetre().find(e => T.some(x => x.k === e.k));
  const provs = [['', 'Mon quotidien', '']].concat(ticketsOn() ? [['tickets', '🍽️ Titres-restaurant', eu(Math.max(0, ticketsSolde() + (p.editId && OPS.find(o => o.id === p.editId)?.provision === 'tickets' ? OPS.find(o => o.id === p.editId).montant : 0)), true)]] : [], lignesProv().map(r => [r.id, `${recIc(r)} ${esc(r.libelle)}`, eu(cagnotte(r.id), true)]), (F.epargne || 0) > 0 ? [['precaution', '🛟 Épargne de précaution', eu(F.epargne, true)]] : []);
  const autre = !!p.autre && !sel, cur = autre ? provs[0] : provs.find(x => x[0] === (p.prov || '')) || provs[0], avecProv = !p.av && !autre && provs.length > 1;
  const chips = [];
  if (autre) chips.push(`<button class="pill" data-act="padautre" aria-pressed="true">🎁 Cadeau hors enveloppe ✕</button>`);
  else if (T.length && !p.av) {
    if (sel) chips.push(`<button class="pill" data-act="padcadq" data-k="${sel.k}" aria-pressed="true">🎁 ${cap(cadNomEvt(sel))} ✕</button>`);
    else { if (proche) chips.push(`<button class="pill" data-act="padcadq" data-k="${proche.k}">🎁 ${cap(cadNomEvt(proche))} ?</button>`); chips.push(`<button class="pill" data-act="padcadopen" aria-expanded="${!!p.cadOpen}">🎁 ${proche ? 'Autre fête…' : 'Anniversaire ou Noël ?'}</button>`); }
  }
  if (!p.cadQ && !autre) chips.push(`<button class="pill" data-act="padav" aria-pressed="${!!p.av}">↪️ Avance${p.av ? ' ✕' : ''}</button>`);
  if (autre) chips.push('<span class="pill" aria-disabled="true">Payé avec : Mon quotidien</span>');
  if (avecProv) chips.push(`<button class="pill" data-act="padprovopen" aria-expanded="${!!p.provOpen}" aria-pressed="${!!p.prov}">Payé avec : ${cur[1]}${cur[2] ? ` · ${cur[2]}` : ''} ▾</button>`);
  const gens = sel && sel.noel ? (cadRec()?.cad.P || []).filter(x => x.n > 0) : [], rc = cadRec();
  const dit = autre ? 'Pour quelqu\'un qui n\'est pas dans vos listes : ce cadeau passe sur votre quotidien. Pour le prévoir l\'an prochain, ajoutez cette personne dans « Anniversaires et Noël ».'
    : sel ? (p.prov === rc?.id ? `Payé par votre provision « ${esc(rc.libelle)} » (${eu(cagnotte(rc.id), true)}). Si elle ne suffit pas, le reste passe sur votre quotidien.` : 'Votre provision est vide : cette dépense compte pour l\'événement, mais passe sur votre quotidien.') : '';
  return `<div class="pills padopts">${chips.join('')}</div>${dit ? `<p class="soft small center" style="margin:6px 0 0">${dit}</p>` : ''}
${gens.length ? `<div class="padlist"><span class="small" style="width:100%;text-align:center;font-weight:800">Pour qui ?</span>${gens.map(x => `<button class="pill" data-act="padcadp" data-v="${x.id}" aria-pressed="${p.cadP === x.id}">${esc(x.l)}</button>`).join('')}<button class="pill" data-act="padcadp" data-v="" aria-pressed="${!p.cadP}">Plusieurs d'entre eux</button><button class="pill" data-act="padcadp" data-v="_autre">Quelqu'un d'autre</button></div>` : ''}
${p.cadOpen && !sel ? `<div class="padlist">${T.slice(0, 8).map(e => `<button class="pill" data-act="padcadq" data-k="${e.k}">🎁 ${cap(cadNomEvt(e))}${e.noel ? '' : ` · ${dShort(e.d)}`}</button>`).join('')}</div>` : ''}
${p.av ? `<input class="note" placeholder="Qui vous remboursera ? (ex. mon employeur)" data-f="pad.qui" value="${esc(p.qui || '')}" maxlength="40" list="avnoms"><datalist id="avnoms">${[...avNoms(), 'Mon employeur'].filter((x, i, a) => a.indexOf(x) === i).map(n => `<option value="${esc(n)}">`).join('')}</datalist>` : ''}
${avecProv && p.provOpen ? `<div class="padlist">${provs.map(x => `<button class="pill" data-act="padprov" data-v="${x[0]}" aria-pressed="${(p.prov || '') === x[0]}">${x[1]}${x[2] ? ` · ${x[2]}` : ''}</button>`).join('')}</div>` : ''}
${p.prov === 'precaution' ? '<p class="soft small">Pour un vrai imprévu : la dépense ne pèse pas sur votre quotidien, elle est prise sur votre coussin. Pensez à le reconstituer.</p>' : ''}`;
}
function padSheet() {
  const p = padS, entree = p.sens === 'entree';
  const sugg = entree ? Object.keys(B.CATS_IN) : B.suggest(OPS);
  const catBtn = (k, c) => `<button class="catb ${p.cat === k ? 'on' : ''}" data-act="padcat" data-k="${k}"><span>${c.ic}</span><b>${c.label}</b></button>`;
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'del'];
  return `<div class="sheet pad"><header><div class="tabs2 mini"><button data-act="padsens" data-v="sortie" aria-pressed="${!entree}">Dépense</button><button data-act="padsens" data-v="entree" aria-pressed="${entree}">Rentrée</button></div><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>
${p.editId ? '' : impInput('📷 Importer une capture de ma banque', 'impbtn')}<div class="amount ${entree ? 'g' : ''}">${p.buf ? esc(p.buf) : '0'}<span> €</span></div>
<div class="keys">${keys.map(k => `<button data-act="key" data-k="${k}" aria-label="${k === 'del' ? 'Effacer' : k}">${k === 'del' ? I.del : k}</button>`).join('')}</div>
<div class="padrow"><div class="pills">${[[today(), 'Aujourd\'hui'], [B.addDays(today(), -1), 'Hier']].map(([d, l]) => `<button class="pill" data-act="paddate" data-v="${d}" aria-pressed="${p.date === d}">${l}</button>`).join('')}<label class="pill datep" aria-pressed="${p.date !== today() && p.date !== B.addDays(today(), -1)}">${p.date !== today() && p.date !== B.addDays(today(), -1) ? dShort(p.date) : 'Autre jour'}<input type="date" data-f="pad.date" value="${p.date}" max="${B.addDays(today(), 60)}"></label></div>
<input class="note" placeholder="Note (facultatif)" data-f="pad.note" value="${esc(p.note)}" maxlength="140">${entree ? '<p class="soft small center">Vos revenus réguliers sont déjà dans votre plan : notez ici l\'exceptionnel (prime, remboursement, vente…).</p>' : padOpts(p)}</div>
${p.cad && !p.editId ? '<div class="row"><button class="btn" data-act="padsave">Enregistrer ce cadeau</button></div>' : entree && p.pick ? `<p class="soft small center">Remboursement de quoi ? Il viendra en déduction de ce poste, sans gonfler vos rentrées.</p>
<div class="cats">${avOuvertes().filter(o => !p.avId || o.id === p.avId).map(o => `<button class="catb" data-act="padavq" data-id="${o.id}"><span>↪️</span><b>Avance · ${esc(avTitre(o))} (${eu(avReste(o), true)})</b></button>`).join('')}${['sante', ...B.suggest(OPS, new Date(), 6).filter(k => k !== 'sante')].slice(0, 6).map(k => `<button class="catb ${p.pour === k ? 'on' : ''}" data-act="padpour" data-k="${k}"><span>${B.CATS[k].ic}</span><b>${B.CATS[k].label}</b></button>`).join('')}<button class="catb ${p.cat === 'rembourse' && !p.pour && p.editId ? 'on' : ''}" data-act="padpour" data-k=""><span>➕</span><b>Rien de précis</b></button></div>` : `<p class="soft small center">${p.editId ? 'Choisissez la catégorie ou enregistrez' : 'Touchez une catégorie pour enregistrer'}</p>
<div class="cats">${entree ? Object.entries(B.CATS_IN).map(([k, c]) => catBtn(k, c)).join('') : sugg.map(k => catBtn(k, B.CATS[k])).join('') + (p.all ? Object.entries(B.CATS).filter(([k]) => !sugg.includes(k)).map(([k, c]) => catBtn(k, c)).join('') + catBtn('epargne', B.CAT_EPARGNE) : `<button class="catb more" data-act="padall"><span>⋯</span><b>Autres</b></button>`)}</div>`}
${p.editId ? `<div class="row"><button class="btn danger sm" data-act="opdel">${arm === 'opdel' ? 'Confirmer la suppression' : 'Supprimer'}</button><button class="btn sm" data-act="padsave">Enregistrer</button></div>` : ''}</div>`;
}

function recsSheet() {
  const f = sheet.f, bl = f === 'sortie' ? blocRecs() : [], list = RECS.filter(r => (!f || r.sens === f) && !B.estEpargne(r) && !bl.includes(r)), tot = list.reduce((x, r) => x + B.mensuel(r), 0);
  const ligne = r => `<button class="op" data-act="recedit" data-id="${r.id}"><span class="cic">${(r.sens === 'entree' ? B.CATS_IN[r.categorie] : B.CATS[r.categorie] || B.CATS.divers)?.ic || '•'}</span><span class="opt"><b>${esc(r.libelle)}${r.actif === false ? ' <small class="tag">en pause</small>' : ''}</b><small>${freqTxt(r)}${r.sens === 'sortie' && !isAuto(r) && !enBloc(r) ? ' · à cocher' : ''}</small></span><span class="opm ${r.sens === 'entree' ? 'g' : ''}">${r.sens === 'entree' ? '+' : '−'}${money(r.montant)}</span></button>`;
  return `<div class="sheet"><header><h3>${f === 'entree' ? 'Ce qui rentre' : 'Ce qui part tout seul'}</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>
${f === 'entree' ? '<p class="soft small">Tout ce qui arrive chaque mois sur votre compte : salaires, loyers perçus, allocations, pension.</p>' : `${RULE}<p class="soft small">Ces montants sont déjà déduits de votre plan : ils ne se notent pas. Ce que vous réglez vous-même (argent de poche) apparaît dans « À cocher ».</p>`}
${bl.length ? '<h4>Chaque mois</h4>' : ''}${list.map(ligne).join('')}
<p class="small">${bl.length ? 'Chaque mois' : 'Total'} : <b>${eu(tot, true)}</b>${bl.length ? '' : ' par mois'}.</p>
${f === 'sortie' ? chInfo(bl, ligne) + epAutoInfo() : ''}
<div class="row">${f === 'entree' ? '<button class="btn sm" data-act="recnew" data-v="entree">Ajouter un revenu</button>' : '<button class="btn sm" data-act="sortnew">Ajouter</button>'}${f === 'sortie' ? '<button class="btn ghost sm" data-act="abos">Détailler mes abonnements</button>' : ''}</div></div>`;
}
// Les virements automatiques vers l'épargne partent aussi tout seuls : on les montre ici, sans les compter deux fois.
function epAutoInfo() {
  const L = lignesEp().filter(isAuto); if (!L.length) return '';
  const t = L.reduce((x, r) => x + B.mensuel(r), 0);
  return `<h4>Partent aussi tout seuls : vos virements vers l'épargne</h4><p class="soft small">Ils quittent votre compte chaque mois, mais l'argent reste à vous. Ils ne sont pas dans ce total : les dépenses certaines à venir ont leur ligne dans Mon plan, le reste est dans « Ce que je mets de côté chaque mois ».</p>${L.map(r => `<button class="op" data-act="recedit" data-id="${r.id}" data-b="plan"><span class="cic">${recIc(r)}</span><span class="opt"><b>${esc(r.libelle)}</b><small>${r.categorie === 'provision' ? (provSubie(r) ? 'dépense certaine à venir' : 'provision pour un projet') : (B.FAMILLES[r.categorie] || {}).precaution ? 'épargne de précaution' : r.categorie === 'epenfants' ? 'épargne des enfants' : 'placement'} · le ${jr(r.jour)}${!epActif(r, B.debutMois(today())) ? ` · à partir ${deMois(epDes(r))}` : ''}</small></span><span class="opm">${money(B.mensuel(r))}</span></button>`).join('')}<p class="small">Vers l'épargne : <b>${eu(t, true)}</b> par mois.</p>`;
}
// Les charges qui ne tombent pas tous les mois ne sont pas ici : elles vivent dans la provision pour charges (Mon plan).
function chInfo(bl, ligne) {
  if (bl.length) return `<h4>🧾 À ranger dans votre provision pour charges</h4>${bl.map(ligne).join('')}<p class="small">Elles ne tombent pas tous les mois : mises de côté chaque mois dans une provision, elles ne secouent plus votre quotidien.</p><div class="row"><button class="btn sm" data-act="chmig">Ranger dans ma provision</button></div>`;
  const P = provCh();
  return `<p class="soft small">Une charge qui ne tombe pas tous les mois (taxe foncière, copropriété, assurance annuelle) ne se met pas ici : ${P ? `<button class="link" data-act="chgo">ajoutez-la à votre provision pour charges</button>, dans Mon plan (${eu(P.montant || 0, true)} par mois).` : `<button class="link" data-act="chgo">créez une provision pour charges</button>. Vous mettez de côté sa part chaque mois, la provision la paie le moment venu.`}</p>`;
}
const jr = j => j === 1 ? '1er' : j;
const freqTxt = r => { const t = freqTxt0(r); if (!['trimestrielle', 'annuelle'].includes(r.frequence) || r.sens !== 'sortie' || B.estEpargne(r)) return t; const nx = B.occurrences(r, today(), B.addDays(today(), 400))[0]; return `${t}${nx ? ` · prochaine : ${dShort(nx)}` : ''}`; };
const freqTxt0 = r => ({ mensuelle: `Chaque mois, le ${jr(r.jour)}`, hebdomadaire: `Chaque ${JOURS[(r.jour || 0) % 7]}`, trimestrielle: `Chaque trimestre, le ${jr(r.jour)} (à partir de ${MOIS[(r.mois || 1) - 1]})`, annuelle: `Chaque année, le ${jr(r.jour)} ${MOIS[(r.mois || 1) - 1]}` }[r.frequence || 'mensuelle']);

// Une provision se reconnaît d'abord à ce qu'elle prépare : son icône en découle (choisie, ou devinée d'après le nom).
const PROV_BUTS = [['Vacances', '🏖️'], ['Noël et fêtes', '🎄'], ['Voiture', '🚗'], ['Impôts à venir', '🏛️'], ['Travaux, équipement', '🔨'], ['Rentrée scolaire', '🎒'], ['Santé', '🩺'], ['Un autre projet', '🎯']];
const provIc = l => { const t = (l || '').toLowerCase(); return /vacance|voyage|séjour|sejour/.test(t) ? '🏖️' : /no[ëe]l|f[êe]te|anniv/.test(t) ? '🎄' : /voiture|auto\b|v[ée]hicule|moto/.test(t) ? '🚗' : /imp[ôo]t|taxe|fisc/.test(t) ? '🏛️' : /travaux|[ée]quipement|maison|cuisine|meuble/.test(t) ? '🔨' : /rentr[ée]e|[ée]cole|scolaire/.test(t) ? '🎒' : /sant[ée]|dentiste|lunettes|m[ée]dical/.test(t) ? '🩺' : /charge/.test(t) ? '🧾' : '🎯'; };
const recIc = r => r.categorie === 'provision' ? (estCh(r) ? '🧾' : r.ic || provIc(r.libelle)) : ((r.sens === 'entree' ? B.CATS_IN[r.categorie] : B.CATS[r.categorie]) || B.CATS.divers).ic;
// Une charge qui ressemble à de l'argent mis de côté pour plus tard : une année future, ou des mots qui l'annoncent.
const airProv = l => { const t = l || '', an = new Date().getFullYear(); return /provision|anticip|mettre de c[ôo]t[ée]|mise de c[ôo]t[ée]|r[ée]serve|cagnotte|augmentation|hausse|pr[ée]voir|futur/i.test(t) || (t.match(/\b20\d\d\b/g) || []).some(y => Number(y) > an); };
// La provision pour charges se reconnaît à ses charges (ou à son nom) : son montant en découle.
const estCh = r => r.categorie === 'provision' && (r.pourCharges || (r.charges || []).length > 0 || (!!r.id && r.id === (provCh() || {}).id));
function chEditor(r) {
  const L = r.charges || [], o = (v, l, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`;
  const mens = chMens(L.map(c => ({ ...c, m: parseEuro(c.mE) || 0 }))), dispo = r.id ? cagnotte(r.id) : 0;
  return `<h4>Ce qu'elle paie</h4><div class="chlist">${L.map((c, i) => `<div class="ch on xtra"><div class="xh"><input data-f="rec.charges.${i}.l" value="${esc(c.l || '')}" placeholder="Nom (ex. taxe foncière)" maxlength="60"></div><p class="chd">Montant prélevé à chaque fois</p><div class="chr"><span class="amt"><input inputmode="decimal" data-f="rec.charges.${i}.mE" value="${esc(c.mE ?? '')}" aria-label="Montant prélevé à chaque fois"><b>€</b></span><select data-f="rec.charges.${i}.f">${o('trimestrielle', 'tous les 3 mois', c.f)}${o('annuelle', 'une fois par an', c.f)}</select></div><p class="chd">Date d'un prélèvement de cette charge</p><div class="chr"><label class="sm">en<select data-f="rec.charges.${i}.mo">${MOISL.map((n, k) => o(k + 1, n, c.mo)).join('')}</select></label><label class="sm">le<select data-f="rec.charges.${i}.j">${Array.from({ length: 31 }, (_, d) => o(d + 1, d + 1, c.j)).join('')}</select></label></div><select class="xcat" data-f="rec.charges.${i}.cat">${XCATS.map(k => o(k, `${B.CATS[k].ic} ${B.CATS[k].label}`, c.cat)).join('')}</select>${parseEuro(c.mE) ? `<p class="chm">→ à mettre de côté : <b>${eu(Math.round(parseEuro(c.mE) / (c.f === 'annuelle' ? 12 : 3)), true)} par mois</b></p>` : ''}<p class="small"><button class="link" data-act="chdel" data-i="${i}">Retirer cette charge</button></p></div>`).join('')}</div>
<button class="btn ghost sm full" data-act="chadd">+ Ajouter une charge</button>
<p class="small">${mens ? `<b>Votre virement vers le livret : ${eu(mens, true)} par mois</b>, la somme de ce qu'il faut mettre de côté pour chaque charge. Il passe avant toute autre épargne.` : 'Ajoutez vos charges : Pépite calcule ce qu\'il faut mettre de côté chaque mois.'}${r.id ? ` Dans la provision aujourd'hui : ${eu(dispo, true)}.` : ''}</p>
${r.id ? '' : `<label>Déjà de côté pour ces charges<span class="amt"><input inputmode="decimal" data-f="rec.init" value="${esc(r.init || '')}"><b>€</b></span></label><p class="small"><button class="link" data-act="chnon">Je n'ai pas de charge de ce genre</button></p>`}`;
}
// Prélèvement mensuel déjà passé ce mois-ci : son montant réel (op liée) reste celui du mois, même si le plan change.
function moisPasse(r) {
  if (!r.id || r.sens !== 'sortie' || B.estEpargne(r) || enBloc(r) || estCh(r) || (r.frequence || 'mensuelle') !== 'mensuelle') return null;
  const m = curMois(), d = B.occurrences(r, m.start, m.next)[0];
  if (!d || d > today() || d < debutSuivi()) return null;
  // Ligne créée ce mois-ci : c'est « Commence » qui décide si ce mois compte.
  const o0 = RECS.find(x => x.id === r.id); if (o0 && ((o0.debut && o0.debut > m.start) || (o0.creeLe && B.key(new Date(o0.creeLe)) >= m.start))) return null;
  return { d, o: OPS.find(o => o.recurrenceId === r.id && o.sens === 'sortie' && o.date >= m.start && o.date < m.next) };
}
// Nouvelle ligne, ou montant changé : ça compte dès ce mois-ci, ou à partir du mois prochain ? Le choix est toujours visible.
function quandHtml(r, isCh) {
  if (isCh) return '';
  const cur = curMois().start, suiv = B.moisSuivant(cur), o0 = r.id ? RECS.find(x => x.id === r.id) : null, v = parseEuro(r.m);
  // Ligne créée ce mois-ci (ou qui ne commence que plus tard) : on peut encore choisir son premier mois.
  const nouv = !r.id || !!(o0 && ((o0.debut && o0.debut > cur) || (o0.creeLe && B.key(new Date(o0.creeLe)) >= cur))), chg = o0 && v != null && v !== o0.montant && !moisPasse(r);
  if (!nouv && !chg) return '';
  const d = B.occurrences({ ...r, jour: Number(r.jour) || 1, actif: true, debut: null, frequence: r.frequence || 'mensuelle' }, cur, suiv)[0];
  const q = r.quand || (o0 && nouv ? (o0.debut > cur ? 'suiv' : 'ce') : d && d <= today() ? 'suiv' : 'ce'), opt = (k, l) => `<option value="${k}" ${q === k ? 'selected' : ''}>${l}</option>`;
  return `<label>${nouv ? 'Commence' : 'Ce nouveau montant compte'}<select data-f="rec.quand">${opt('ce', nouv ? `ce mois-ci (${nomMois(cur)})` : `dès ce mois-ci (${nomMois(cur)})`)}${opt('suiv', `${nouv ? 'en' : 'à partir de'} ${nomMois(suiv)}`)}</select></label><p class="soft small">${q === 'ce' ? `Compté dès ${nomMois(cur)} : votre reste du mois change tout de suite.` : `${cap(nomMois(cur))} n'est pas touché : votre reste du mois ne bouge pas.`}</p>`;
}
function recEditSheet() {
  const r = sheet.r, ep = B.estEpargne(r), charge = r.sens === 'sortie' && !ep, isCh = estCh(r), prov = r.categorie === 'provision', cats = r.sens === 'entree' ? B.CATS_IN : ep ? Object.fromEntries(B.EPARGNE_CATS.map(k => [k, B.CATS[k]])) : Object.fromEntries(Object.entries(B.CATS).filter(([k]) => !B.EPARGNE_CATS.includes(k)));
  const opt = (v, l, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`;
  return `<div class="sheet"><header><h3>${isCh ? 'Provision pour charges' : r.id ? 'Modifier' : prov ? 'Nouvelle provision' : ep ? 'Épargne ou placement' : r.sens === 'entree' ? 'Nouveau revenu' : 'Nouvelle charge'}</h3><button class="iconbtn" data-act="${sheet.back === 'plan' ? 'close' : sheet.back === 'abos' ? 'abos' : 'recs'}" data-v="${r.sens}" aria-label="Retour">‹</button></header>
${prov && !isCh ? `<h4>Pour quoi ?</h4><div class="pills">${PROV_BUTS.map(([l, ic], i) => `<button class="pill" data-act="recbut" data-i="${i}" aria-pressed="${(r.ic || provIc(r.libelle)) === ic}">${ic} ${l}</button>`).join('')}</div>` : ''}
<label>Nom<input data-f="rec.libelle" value="${esc(r.libelle || '')}" maxlength="60" placeholder="${prov ? 'Ex. hausse des impôts 2028' : r.sens === 'entree' ? 'Salaire' : 'Loyer'}"></label>
${charge && !r.lienPepite ? airProv(r.libelle) ? `<div class="hint"><p><b>On dirait une provision.</b> De l'argent que vous mettez de côté chaque mois pour une dépense à venir n'est pas une charge : il reste à vous. Sa place est dans « Ce que je mets de côté chaque mois ».</p><div class="row"><button class="btn sm" data-act="recprov">En faire une provision</button></div></div>` : `<p class="soft small">De l'argent que vous mettez de côté pour une dépense à venir ? <button class="link" data-act="recprov">C'est une provision</button></p>` : ''}
${r.lienPepite ? `<p class="soft small">Rien à cocher : chaque « C'est donné » et « C'est rangé » touché dans C'est Pépite Cagnotte est noté ici comme dépense, à la date où vous donnez l'argent. L'argent offert par d'autres (grands-parents, amis) n'est pas compté.</p><p class="soft small">Prévu : <b>${eu(pocheMoyenne() ?? pocheMois())}</b> par mois, ${pocheMoyenne() != null ? 'la moyenne de ce que vous avez vraiment versé ces derniers mois' : 'd’après la paie de vos enfants, en attendant un mois complet de versements réels'}. Décochez un enfant pour l'exclure.</p>${kidsChecks('px')}<div class="row"><button class="btn ghost sm" data-act="pxfree">Saisir le montant moi-même</button></div>` : isCh ? '' : `<label>Montant<span class="amt"><input inputmode="decimal" data-f="rec.m" value="${esc(r.m)}"><b>€</b></span></label>${moisPasse(r) ? `<label>Prélevé en ${nomMois(curMois().start)} (le ${jo(moisPasse(r).d)})<span class="amt"><input inputmode="decimal" data-f="rec.mMois" value="${esc(r.mMois ?? inEuro(moisPasse(r).o ? moisPasse(r).o.montant : r.montant))}"><b>€</b></span></label><p class="soft small">Le prélèvement de ce mois-ci est déjà passé : il garde son montant réel. Le montant au-dessus vaut pour les mois suivants. Pas prélevé ce mois-ci ? Mettez 0.</p>` : ''}${quandHtml(r, isCh)}`}
${r.sens === 'sortie' && (r.categorie === 'immolocatif' || (r.categorie === 'logement' && /cr[ée]dit|pr[êe]t|emprunt|immo|pinel|lmnp/i.test(r.libelle || ''))) ? `<p class="hint">${LOGRULE}</p>` : ''}${isCh ? '<p class="soft small">Mise de côté chaque mois sur un livret réservé, elle paie vos charges quand elles tombent : votre quotidien ne les voit pas passer.</p>' : prov && !r.famOn ? `<p class="soft small">Une provision met de côté, chaque mois, l'argent d'une dépense qui viendra. <button class="link" data-act="recfam">Plutôt de l'épargne ou un placement ?</button></p>` : `<label>${ep ? 'Famille' : 'Catégorie'}<select data-f="rec.categorie">${r.sens === 'entree' ? Object.entries(cats).map(([k, c]) => opt(k, `${c.ic} ${c.label}`, r.categorie)).join('') : (ep ? B.EPARGNE_CATS : Object.keys(B.CATS).filter(k => !B.EPARGNE_CATS.includes(k))).map(k => opt(k, `${B.CATS[k].ic} ${B.CATS[k].label}`, r.categorie)).join('')}</select></label>${ep ? `<p class="soft small">${cap(B.FAMILLES[r.categorie].dispo)} · ${B.FAMILLES[r.categorie].risque}. Exemples : ${B.FAMILLES[r.categorie].ex}.</p>` : ''}`}
${isCh ? chEditor(r) : `<label>Fréquence<select data-f="rec.frequence">${[['mensuelle', 'Chaque mois'], ['hebdomadaire', 'Chaque semaine'], ...(charge && !enBloc(r) ? [] : [['trimestrielle', 'Chaque trimestre'], ['annuelle', 'Chaque année']])].map(([k, l]) => opt(k, l, r.frequence || 'mensuelle')).join('')}</select></label>${charge && !enBloc(r) ? `<p class="soft small">Trimestrielle ou annuelle ? <button class="link" data-act="chgo">Ajoutez-la à votre provision pour charges</button> : elle ne pèsera plus sur un seul mois.</p>` : ''}`}
${isCh ? `<label>Jour du virement vers votre livret<small class="soft">chaque mois ; le 1er ou le 2, quand la paie est déjà arrivée</small><select data-f="rec.jour">${Array.from({ length: 31 }, (_, i) => opt(i + 1, i + 1, r.jour)).join('')}</select></label>` : r.frequence === 'hebdomadaire' ? `<label>Jour<select data-f="rec.jour">${[1, 2, 3, 4, 5, 6, 0].map(d => opt(d, JOURS[d], r.jour)).join('')}</select></label>` : `<label>Le<select data-f="rec.jour">${Array.from({ length: 31 }, (_, i) => opt(i + 1, i + 1, r.jour)).join('')}</select></label>`}
${!isCh && enBloc(r) ? `<label>${r.frequence === 'annuelle' ? 'Mois' : 'Premier mois'}<select data-f="rec.mois">${MOIS.map((m, i) => opt(i + 1, m, r.mois || new Date().getMonth() + 1)).join('')}</select></label>${charge && r.id ? `<p class="small">Cette charge ne tombe pas tous les mois : sa place est dans votre provision pour charges. <button class="link" data-act="chmig">L'y ranger</button></p>` : ''}` : ''}
<label class="chk"><input type="checkbox" data-f="rec.auto" ${('auto' in r ? r.auto : isAuto(r)) ? 'checked' : ''}><span>${r.sens === 'entree' ? 'Versé automatiquement sur mon compte' : ep ? 'Versé automatiquement (virement programmé ou prélèvement)' : 'Prélevé automatiquement'} : déjà déduit de votre plan. Décochez si vous le réglez vous-même : il apparaîtra dans « À cocher ».</span></label>
${r.sens === 'entree' ? `<label class="chk"><input type="checkbox" data-f="rec.estPaie" ${r.estPaie ? 'checked' : ''}><span>C'est ma paie principale (sa date sert à savoir quel mois votre épargne finance)</span></label>` : ''}
${prov && !isCh ? `<label class="chk"><input type="checkbox" data-f="rec.subie" ${provSubie(r) ? 'checked' : ''}><span>Dépense certaine : elle tombera quoi qu'il arrive (impôts, charges…). Décochez pour un projet que vous choisissez (vacances, voiture…).</span></label>` : ''}
<label class="chk"><input type="checkbox" data-f="rec.pause" ${r.actif === false ? 'checked' : ''}><span>En pause</span></label>
${r.id && (RECS.find(x => x.id === r.id) || {}).categorie === 'provision' && !B.estEpargne(r) ? `<p class="small warn">⚠️ Avec cette famille, la ligne quitte vos provisions et passe dans ce qui part tout seul : sa cagnotte et ses charges ne seront plus suivies.</p>` : ''}${r.id && isCh && arm === 'recdel' ? `<p class="small warn">⚠️ Supprimer la provision, c'est retirer ${et((r.charges || []).map(c => `« ${esc(c.l)} »`)) || 'vos charges'} de votre plan : elles ne seront plus prévues nulle part, et votre objectif paraîtra plus facile qu'il ne l'est. Pour arrêter les versements un temps, cochez plutôt « En pause ».</p>` : ''}${r.id && r.categorie === 'abonnements' && sheet.back !== 'abos' ? '<p class="small"><button class="link" data-act="abos">Voir et détailler tous mes abonnements</button></p>' : ''}<div class="row">${r.id ? `<button class="btn danger sm" data-act="recdel">${arm === 'recdel' ? 'Confirmer' : 'Supprimer'}</button>` : ''}<button class="btn sm" data-act="recsave">Enregistrer</button></div></div>`;
}


// Vie courante détaillée : un budget par poste de dépense variable (hors prélèvements).
const RULE = `<div class="rule"><div><b>📅 Prélèvements et virements automatiques</b><span>Ce qui part (ou arrive) tout seul, à une date connue : loyer, crédit, assurance, mutuelle, abonnements, cantine. Si le montant varie un peu (électricité, eau), mettez le montant habituel : vous corrigerez dans l'historique.</span></div><div><b>🛒 Dépenses du quotidien</b><span>Ce que vous payez vous-même, par carte ou en espèces, au fil du mois : courses, carburant, pharmacie, sorties, cadeaux.</span></div></div>`;
const VIECATS = ['courses', 'midi', 'transport', 'sante', 'enfants', 'sorties', 'loisirs', 'shopping', 'beaute', 'cadeaux', 'divers'];
const VIELBL = { transport: 'Carburant et déplacements' };
const VIEHELP = { courses: 'supermarché, drive, marché', midi: 'cantine d\'entreprise, sandwichs', transport: 'carburant, péages, parking, tickets', sante: 'pharmacie, restes à charge', enfants: 'vêtements, fournitures, sorties', sorties: 'restaurants, cafés, cinéma', loisirs: 'sport, culture, hobbies', shopping: 'vêtements, maison, high-tech', beaute: 'coiffeur, manucure, soins, produits', cadeaux: 'anniversaires, fêtes', divers: 'le reste' };
const vcTotal = vc => { const vals = VIECATS.map(k => parseEuro(vc?.[k])).filter(v => v != null); return vals.length ? vals.reduce((a, b) => a + b, 0) : null; };
const vcFromF = () => { const bc = F.reglages.budgetsCat; if (bc) return Object.fromEntries(VIECATS.map(k => [k, bc[k] ? inEuro(bc[k]) : ''])); const v = F.reglages.vieCourante; return Object.fromEntries(VIECATS.map(k => [k, k === 'courses' && v ? inEuro(v) : ''])); };
const vcToCents = vc => Object.fromEntries(VIECATS.map(k => [k, parseEuro(vc[k])]).filter(([, v]) => v));
// Part déjà prélevée chaque mois pour une catégorie (abonnement de transport, cantine…) : à ne pas compter deux fois.
const fixeCat = k => F ? RECS.filter(r => r.sens === 'sortie' && r.categorie === k && r.actif !== false).reduce((t, r) => t + B.mensuel(r), 0)
  : ob ? CHARGES.filter(c => c.cat === k && ob.ch[c.k]?.on && (!c.kid || ob.kids)).reduce((t, c) => t + (parseEuro(ob.ch[c.k].m) || 0), 0) + (ob.extra || []).filter(x => x.cat === k).reduce((t, x) => t + (parseEuro(x.m) || 0), 0) : 0;
const vcInputs = (prefix, vc) => `<div class="vc">${VIECATS.map(k => `<label class="vcl"><span>${B.CATS[k].ic} ${VIELBL[k] || B.CATS[k].label}<small>${VIEHELP[k]}${fixeCat(k) ? `<em>déjà prélevé : ${eu(fixeCat(k), true)} par mois, n'indiquez que le reste</em>` : ''}</small></span><span class="amt"><input inputmode="decimal" data-f="${prefix}.${k}" value="${esc(vc[k] || '')}" placeholder="0"><b>€</b></span></label>`).join('')}<div class="vct"><span>Total dépenses du quotidien</span><b>${eu(vcTotal(vc) || 0, true)} par mois</b></div></div>`;
function quotSheet() {
  const vc = sheet.q, vie = vcTotal(vc), mes = vieMesuree(), moy = moyennes();
  return `<div class="sheet"><header><h3>Mon quotidien</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>${baisses().length ? `<div class="card">${baissesHTML()}</div>` : ''}${RULE}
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
  const n = {};
  for (const c of cs) for (const o of OPS) if (o.date >= c.start && o.date < c.next && B.valDep(o) && B.estNotee(o) && !estExc(B.catDep(o), c.start)) t[B.catDep(o)] = (t[B.catDep(o)] || 0) + B.valDep(o);
  for (const k in t) { const nk = cs.filter(c => !estExc(k, c.start)).length || 1; t[k] = Math.round(t[k] / nk); }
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
  const G = aboGlobal(), abos = RECS.filter(r => (r.categorie === 'abonnements' || r.categorie === 'telecom') && r !== G);
  const tot = [...abos, ...(G ? [G] : [])].reduce((s, r) => s + B.mensuel(r), 0);
  return `<div class="sheet"><header><h3>Le tour de vos abonnements</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>
<p>Regardez vos derniers relevés et pensez à tout : vidéo et musique en streaming, stockage en ligne, presse, salle de sport, applis, box TV, jeux, assurances téléphone, dons mensuels.</p>
${G ? `<div class="card"><button class="op" data-act="recedit" data-id="${G.id}" data-b="abos"><span class="opt"><b>Pas encore détaillé</b><small>la ligne « ${esc(G.libelle)} » du premier lancement</small></span><span class="opm">${money(G.montant)}</span></button><p class="soft small">Chaque abonnement ajouté ci-dessous en est retiré : rien n'est compté deux fois.</p></div>` : ''}
${abos.length || G ? `<div class="card">${abos.map(r => `<button class="op" data-act="recedit" data-id="${r.id}" data-b="abos"><span class="opt"><b>${esc(r.libelle)}</b><small>${freqTxt(r)}</small></span><span class="opm">${money(r.montant)}${r.frequence && r.frequence !== 'mensuelle' ? `<small class="soft"> soit ${eu(B.mensuel(r))}/mois</small>` : ''}</span></button>`).join('')}<p class="small">Soit <b>${eu(tot * 12, true)} par an</b>.</p></div>` : ''}
<p class="soft small">Détaillez-les un par un : chacun a sa date de prélèvement, certains sont annuels, et c'est en les voyant côte à côte qu'on repère ceux qui ne servent plus. </p>
<div class="pills">${ABOS.map(a => `<button class="pill" data-act="recnew" data-v="sortie" data-c="abonnements" data-l="${a}">+ ${a}</button>`).join('')}</div>
<p class="soft small">Un abonnement payé pour votre activité professionnelle n'a pas sa place ici : il relève des comptes de l'entreprise.</p>
<div class="row"><button class="btn ghost sm" data-act="recnew" data-v="sortie" data-c="abonnements">Autre abonnement</button><button class="btn gr sm" data-act="abosok">J'ai fait le tour</button></div></div>`;
}

function marcheSheet(ks) {
  const M = marches(), L = M.filter(x => ks.includes(x.k) || ks.includes(x.n)), m = L.at(-1); if (!m) return '';
  const der = m === M.at(-1), suiv = M.find(x => !x.ok && !L.includes(x));
  if (L.length > 1 || m.parEpargne || (m.acquise && !m.actions.every(a => a.done))) {
    return `<div class="sheet cele">${MASCOT(der ? 'cest-pepite' : 'fiere', 'xl', der ? 'flag' : 'wave', 'wide')}<h3>${L.length > 1 ? `${L.length} marches déjà acquises !` : `Marche ${m.n} déjà acquise !`}</h3>
<p>Votre épargne disponible atteint déjà ${L.length > 1 ? 'leurs objectifs' : 'son objectif'} : ${L.map(x => `<b>${x.titre}</b>`).join(' et ')}. Bravo, vous partez avec une longueur d'avance.</p>
<p class="soft">Les autres actions de ${L.length > 1 ? 'ces marches' : 'cette marche'} restent à cocher si vous le souhaitez. ${suiv ? `Votre prochaine marche : ${suiv.titre}.` : ''}</p>
<button class="btn full" data-act="close">Continuer</button></div>`;
  }
  return `<div class="sheet cele">${MASCOT(der ? 'cest-pepite' : 'fiere', 'xl', der ? 'flag' : 'wave', 'wide')}<h3>${der ? 'C\'est Pépite !' : `Marche ${m.n} franchie !`}</h3><p><b>${m.titre}</b> : ${m.but}</p>
${der ? '<p class="soft">Votre coussin est constitué. Les marches suivantes arrivent bientôt dans l\'appli.</p>' : `<p class="soft">Prochaine marche : ${M[M.indexOf(m) + 1].titre}.</p>`}
<button class="btn full" data-act="close">Continuer</button></div>`;
}

// « Qui a créé Pépite ? », comme dans l'appli enfants : l'histoire du créateur et ce que l'appli ne fera jamais.
function aproposSheet() {
  return `<div class="sheet"><header><h3>À propos</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>
<article class="about"><div class="aboutid"><img src="img/matthieu.jpg" alt="Portrait de Matthieu, créateur de Pépite" width="88" height="88"><div><h2>Qui a créé Pépite ?</h2><p class="soft">Matthieu, papa de trois enfants</p></div></div>
<p>J'ai découvert l'investissement à 35 ans. Avant, rien : pas un euro placé pendant des années, faute de savoir comment faire. Personne ne me l'avait appris.</p>
<p>Alors j'ai appris à la dure. Je me suis formé au métier de conseiller en investissements financiers (CIF), puis j'ai suivi avec ORICA les formations IOBSP niveau 1 et IAS niveau 3, pour comprendre ces arcanes de l'intérieur.</p>
<div class="chips"><span>Formé au métier de CIF</span><span>IOBSP niveau 1</span><span>IAS niveau 3 · ORICA</span></div>
<p>J'ai d'abord créé C'est Pépite pour mes enfants. Pépite Épargne, c'est l'appli des parents : on fait son plan une fois, on note ses dépenses, et l'appli dit chaque jour ce qu'il reste pour le mois, une fois l'épargne mise de côté.</p>
<blockquote>Pépite Épargne, c'est l'outil que j'aurais aimé avoir à 25 ans : pour commencer à épargner dix ans plus tôt.</blockquote>
<p class="note">Pépite Épargne est un outil d'organisation budgétaire. Il ne constitue pas un conseil en investissement.</p></article></div>`;
}
function simpleSheet(t, body, foot) { return `<div class="sheet"><header><h3>${t}</h3><button class="iconbtn" data-act="close" aria-label="Fermer">✕</button></header>${body}${foot || ''}</div>`; }

function sheetView() {
  if (!sheet) return '';
  let h = '';
  const t = sheet.t;
  if (t === 'pad') h = padSheet();
  else if (t === 'recs') h = recsSheet();
  else if (t === 'mois') h = moisSheet();
  else if (t === 'journal') h = jSheet();
  else if (t === 'rec') h = recEditSheet();
  else if (t === 'quot') h = quotSheet();
  else if (t === 'familles') h = famillesSheet();
  else if (t === 'imp') h = impSheet();
  else if (t === 'solde') h = soldeSheet();
  else if (t === 'foyer') h = foyerSheet();
  else if (t === 'rejoindre') h = rejoindreSheet();
  else if (t === 'fiche') h = ficheSheet();
  else if (t === 'abos') h = abosSheet();
  else if (t === 'marche') h = marcheSheet(sheet.ns || [sheet.n]);
  else if (t === 'bienvenue') { const c = calc(); h = `<div class="sheet cele">${MASCOT('contente', 'xl', 'wave', 'wide')}<h3>Bienvenue !</h3>${enRodage() ? `<p>Votre plan est prêt. Votre suivi démarre le <b>1er ${nomMois(debutSuivi())}</b> : d'ici là, prenez le pli de noter vos dépenses, sans que ça compte.</p>` : `<p>Ce mois-ci, il vous reste <b>${eu(c.reste, true)}</b> pour votre quotidien.</p>`}<p class="soft">Notez chaque dépense avec le bouton +. Les prélèvements, eux, sont déjà dans votre plan.</p><button class="btn full" data-act="guidego">Comment ça marche ?</button></div>`; }
  else if (t === 'cad') h = cadSheet();
  else if (t === 'ep') h = simpleSheet('Mon épargne disponible', `<p>Le total de ce que vous avez de côté et pourriez utiliser en cas d'imprévu (livrets, comptes d'épargne), sans l'épargne de vos enfants ni vos provisions (vacances, charges…) : Pépite compte leurs cagnottes à part, dans Mon plan. L'appli ne le voit pas : c'est vous qui le tenez à jour.</p><label>Montant<span class="amt"><input inputmode="decimal" data-f="sheet.v" value="${esc(sheet.v ?? inEuro(epargne()))}"><b>€</b></span></label>`, `<div class="row"><button class="btn" data-act="epsave">Enregistrer</button></div>`);
  else if (t === 'mois') h = simpleSheet('La taille de votre coussin', `<p>On conseille souvent 3 mois de dépenses essentielles, et plutôt 6 si vos revenus sont irréguliers (indépendant, intérim, primes variables).</p><div class="pills">${[3, 4, 5, 6].map(n => `<button class="pill" data-act="moisset" data-v="${n}" aria-pressed="${(F.reglages.moisCoussin || 3) === n}">${n} mois</button>`).join('')}</div><p class="soft small">Soit ${eu(besoin() * (F.reglages.moisCoussin || 3), true)} avec ${F.reglages.moisCoussin || 3} mois.</p>`, `<div class="row"><button class="btn gr" data-act="moisok">Valider</button></div>`);
  else if (t === 'occ') h = simpleSheet('Modifier avant de confirmer', `<p>${esc(sheet.r.libelle)}, prévu ${dDay(sheet.d)}.</p><label>Montant réel<span class="amt"><input inputmode="decimal" data-f="sheet.v" value="${esc(sheet.v)}"><b>€</b></span></label>${B.estEpargne(sheet.r) ? '' : `<p class="soft small">Prévu : ${eu(sheet.r.montant)}. Si vous payez moins, la différence revient à votre quotidien du mois ; si vous payez plus, elle en est retirée. Le montant prévu dans votre plan ne change pas.</p>`}`, `<div class="row"><button class="btn ghost sm" data-act="occskip">Pas ce mois-ci</button><button class="btn gr sm" data-act="occsave">Confirmer</button></div>`);
  else if (t === 'notifs') h = notifsSheet();
  else if (t === 'chman') h = chManSheet();
  else if (t === 'avs') h = avSheet();
  else if (t === 'hq') h = horsSheet();
  else if (t === 'cpt') h = cptSheet();
  else if (t === 'epanew') { h = simpleSheet('Ajouter une épargne', `<p class="soft small">De l'argent mis à l'abri, disponible sans risque de perte. Les placements à plus long terme (assurance-vie, bourse, immobilier) se rangent dans « Mes placements ».</p>
<button class="opt-c" data-act="recnew" data-v="epargne" data-c="livret" data-l="Épargne de précaution"><b>🛟 Épargne de précaution</b><small>Pour les imprévus, sur un livret disponible à tout moment. Elle compte pour votre coussin.</small></button>
<button class="opt-c" data-act="recnew" data-v="epargne" data-c="epenfants" data-l="Épargne des enfants"><b>🐷 Épargne des enfants</b><small>Ce que vous mettez de côté pour eux : livret, compte à leur nom. Elle leur appartient, elle ne compte pas dans votre coussin.</small></button>
<button class="opt-c" data-act="recnew" data-v="epargne" data-c="livret" data-l=""><b>💰 Une autre épargne</b><small>Un autre livret ou compte épargne, à vous de le nommer. Disponible à tout moment, il compte aussi pour votre coussin.</small></button>`); }
  else if (t === 'subies') { const L = lignesEp().filter(provSubie), tt = L.reduce((x, r) => x + B.mensuel(r), 0); h = simpleSheet('Mes dépenses certaines à venir', `<p class="soft small">Des dépenses qui tomberont quoi qu'il arrive, mais pas tous les mois : charges trimestrielles ou annuelles, hausse d'impôts annoncée… Chaque mois, vous en mettez une part de côté sur un livret réservé. Ce n'est pas un choix d'épargne : Pépite les compte avec ce qui est subi, avant ce que vous pouvez mettre de côté.</p>
${L.map(r => `<button class="op" data-act="recedit" data-id="${r.id}" data-b="plan"><span class="cic">${recIc(r)}</span><span class="opt"><b>${esc(r.libelle)}</b><small>cagnotte : ${eu(Math.max(0, cagnotte(r.id)), true)} · ${isAuto(r) ? 'automatique' : 'à cocher'}${!epActif(r, B.debutMois(today())) ? ` · à partir ${deMois(epDes(r))}` : ''}${estCh(r) && (r.charges || []).length ? ` · paie ${et((r.charges || []).map(c => esc(c.l)))}` : ''}</small></span><span class="opm">${money(B.mensuel(r))}</span></button>`).join('') || '<p class="soft small">Aucune pour l\'instant.</p>'}
${L.length ? `<p class="small">Total : <b>${eu(tt, true)}</b> par mois.</p>` : ''}<div class="row"><button class="btn sm" data-act="provnew">Ajouter</button></div>`); }
  else if (t === 'sortnew') { const P = provCh(); h = simpleSheet('Qu\'est-ce qui part ?', `<p class="soft small">Ce qui quitte votre compte tout seul n'est pas toujours une dépense : un virement vers votre épargne reste à vous. Pépite les range à part.</p>
<button class="opt-c" data-act="recnew" data-v="sortie"><b>🧾 Une charge chaque mois</b><small>Loyer, crédit, énergie, assurance, abonnement, impôt mensualisé : de l'argent dépensé.</small></button>
<button class="opt-c" data-act="chgo"><b>📅 Une charge qui ne tombe pas tous les mois</b><small>Taxe foncière, copropriété, assurance annuelle : ${P ? 'elle rejoint votre provision pour charges' : 'Pépite crée une provision pour charges qui la paiera'}.</small></button>
<button class="opt-c" data-act="recnew" data-v="epargne" data-c="provision" data-l=""><b>🎯 De l'argent mis de côté pour une dépense à venir</b><small>Vacances, voiture, Noël, hausse d'impôts prévue… C'est une provision : l'argent reste à vous.</small></button>
<button class="opt-c" data-act="recnew" data-v="epargne" data-c="livret" data-l=""><b>🏦 De l'épargne ou un placement</b><small>Épargne de précaution, livret, assurance-vie, PEA… comptés dans ce que vous mettez de côté.</small></button>`); }
  else if (t === 'caddeja') {
    const r = cadRec(), e = cadFenetre().find(x => x.k === sheet.k), L = OPS.filter(o => o.sens === 'sortie' && !o.cad && !o.recurrenceId && !o.avance && o.date >= B.addDays(today(), -60) && o.date <= today()).slice(0, 60);
    const tot = L.filter(o => sheet.sel[o.id]).reduce((x, o) => x + o.montant, 0);
    h = simpleSheet(`🎁 Déjà payé pour ${e ? (e.noel ? 'Noël' : `l'anniversaire ${dePrenom(esc(e.l || '?'))}`) : 'cet événement'}`, `<p class="soft small">Cochez les dépenses qui en font partie, même classées ailleurs (courses pour la fête, déco…). Elles gardent leur catégorie ; votre provision les paie jusqu'à son dernier euro${r ? ` (${eu(Math.max(0, cagnotte(r.id)), true)} aujourd'hui)` : ''}, le reste passe sur votre quotidien.</p>
<div class="list">${L.length ? L.map(o => `<label class="chk"><input type="checkbox" data-act="cadsel" data-id="${o.id}" ${sheet.sel[o.id] ? 'checked' : ''}><span><b>${esc(o.note || catLbl(o).label)}</b> · ${eu(o.montant)}<br><small class="soft">${catLbl(o).label} · ${dShort(o.date)}${o.provision ? ' · déjà payée par une provision' : ''}</small></span></label>`).join('') : '<p class="soft small">Aucune dépense ces deux derniers mois.</p>'}</div>
<div class="row"><button class="btn" data-act="caddejaok" ${tot ? '' : 'disabled'}>Rattacher${tot ? ` ${eu(tot, true)}` : ''}</button></div>`);
  }
  else if (t === 'provnew') { const P = provCh(); h = simpleSheet('Une provision, pour quoi ?', `<p class="soft small">Une provision met de côté chaque mois l'argent d'une dépense qui viendra, pour qu'elle ne pèse pas sur un seul mois.</p><button class="opt-c" data-act="chgo"><b>${P ? 'Une charge de plus pour ma provision pour charges' : 'Des charges qui ne tombent pas tous les mois'}</b><small>Taxe foncière, copropriété, assurance à l'année… Pépite calcule le versement à partir de leurs montants et vous prévient quand elles tombent.</small></button><button class="opt-c" data-act="cadgo"><b>🎁 Les cadeaux de l'année</b><small>Anniversaires et Noël : ${cadRec() ? 'revoir les personnes et les montants' : 'un montant par personne, Pépite calcule le reste'}.</small></button><button class="opt-c" data-act="recnew" data-v="epargne" data-c="provision" data-l=""><b>Un projet ou une dépense prévue</b><small>Vacances, voiture, rentrée scolaire… Vous choisissez le montant à mettre de côté chaque mois.</small></button>`); }
  else if (t === 'cadeau') h = cadeauSheet();
  else if (t === 'tickets') h = simpleSheet('Titres-restaurant', `<p class="small">Indiquez ce que vous recevez chaque mois sur votre carte ou en tickets, part de l'employeur et la vôtre comprises. Votre part est déjà retirée de votre salaire : ne la comptez pas en plus.</p><div class="field"><span>Montant reçu chaque mois</span><div class="amt"><input inputmode="decimal" data-f="sheet.v" value="${esc(sheet.v ?? (F.reglages.tickets ? inEuro(F.reglages.tickets) : ''))}" placeholder="180"><b>€</b></div></div><div class="field"><span>Solde actuel de votre carte</span><div class="amt"><input inputmode="decimal" data-f="sheet.s" value="${esc(sheet.s ?? (ticketsOn() ? inEuro(Math.max(0, ticketsSolde())) || '0' : ''))}" placeholder="90"><b>€</b></div></div><p class="soft small">Le montant affiché dans l'appli de votre carte. Ensuite, Pépite ajoute votre crédit chaque 1er du mois et retire ce que vous payez avec. Un écart ? Revenez ici corriger le solde.</p><div class="field"><span>Plafond d'utilisation par jour</span><div class="amt"><input inputmode="decimal" data-f="sheet.j" value="${esc(sheet.j ?? inEuro(F.reglages.ticketsJour || 2500))}"><b>€</b></div></div><p class="soft small">25 € par jour en France pour la plupart des titres. Au-delà, l'appli compte la différence sur votre quotidien, comme le fait le terminal de paiement.</p><p class="soft small">Ensuite, au moment de noter un repas, choisissez « Payé avec : Titres-restaurant ». Il ne compte pas dans votre quotidien : votre budget « Midi » ne couvre plus que ce que vous payez en plus. Ce qui n'est pas dépensé reste disponible le mois suivant.</p>`, `<button class="btn full" data-act="ticketsave">Enregistrer</button>${ticketsOn() ? '<button class="link center" data-act="ticketsoff">Je n\'ai plus de titres-restaurant</button>' : ''}`);
  else if (t === 'avis') h = simpleSheet('Donner mon avis', `<p class="soft">Une idée, un bug, une remarque : tout est lu.</p><textarea data-f="sheet.v" rows="6" maxlength="2000">${esc(sheet.v || '')}</textarea>`, `<div class="row"><button class="btn" data-act="avissend">Envoyer</button></div>`);
  else if (t === 'pin') h = simpleSheet(pinHash ? 'Retirer le code' : 'Choisir un code', pinHash ? '<p>Le code d\'accès sera retiré de ce téléphone.</p>' : `<p>4 chiffres, demandés à chaque ouverture sur ce téléphone.</p><input class="pinin" inputmode="numeric" maxlength="4" data-f="sheet.v" value="${esc(sheet.v || '')}" autocomplete="off">`, `<div class="row"><button class="btn" data-act="pinsave">${pinHash ? 'Retirer' : 'Activer'}</button></div>`);
  else if (t === 'guide') h = guideSheet();
  else if (t === 'peps') { const ids = sheet.ids; h = `<div class="sheet cele">${MASCOT('eblouie', 'xl', 'wave', 'wide')}<h3>${ids.length > 1 ? `${ids.length} nouvelles pépites !` : 'Nouvelle pépite !'}</h3>${ids.length === 1 ? `${pepSVG(ids[0], 'pep big')}<p><b>${PEP[ids[0]].t}</b> : ${PEP[ids[0]].c.charAt(0).toLowerCase() + PEP[ids[0]].c.slice(1)}.</p><p class="soft small">Une pépite ${MATS[PEP[ids[0]].mat].mat}.</p>` : `<div class="pepgrid">${ids.map(id => `<div class="pepc on">${pepSVG(id)}<b>${PEP[id].t}</b></div>`).join('')}</div>`}<button class="btn full" data-act="close">Continuer</button><button class="link" data-act="go" data-v="pepites">Voir ma collection</button></div>`; }
  else if (t === 'pepzoom') { const id = sheet.id; h = `<div class="sheet cele">${pepSVG(id, 'pep big')}<h3>${PEP[id].t}</h3><p>${PEP[id].c}.</p><p class="soft small">Une pépite ${MATS[PEP[id].mat].mat}, gagnée le ${dLong((F.pepites || {})[id] || today())}.</p><button class="btn full" data-act="close">Fermer</button></div>`; }
  else if (t === 'installhow') h = simpleSheet('Installer l\'appli', isIOS ? `<ol class="steps"><li>Ouvrez cette page dans <b>Safari</b>.</li><li>Touchez le bouton <b>Partager</b> (le carré avec une flèche vers le haut).</li><li>Choisissez <b>Sur l'écran d'accueil</b>, puis <b>Ajouter</b>.</li></ol>` : `<ol class="steps"><li>Ouvrez cette page dans <b>Chrome</b>.</li><li>Touchez le menu <b>⋮</b> en haut à droite.</li><li>Choisissez <b>Installer l'application</b> ou <b>Ajouter à l'écran d'accueil</b>.</li></ol>`, '<div class="row"><button class="btn full" data-act="close">J\'ai compris</button></div>');
  else if (t === 'apropos') h = aproposSheet();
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
  else h = ({ home: homeView, plan: planView, diag: diagView, objectif: objView, hist: histView, escalier: escalierView, reglages: reglagesView, pepites: pepitesView, admin: adminView }[view] || homeView)() + sheetView();
  if (toast) h += `<div class="toast" role="status"><span>${esc(toast.msg)}${toast.small ? `<small>${esc(toast.small)}</small>` : ''}</span>${toast.undo?.tk ? `<button data-act="tkuse">Oui, ${eu(toast.undo.tk, true)}</button><button data-act="tkno">Non</button>` : toast.undo ? '<button data-act="undo">Annuler</button>' : ''}</div>`;
  Idiomorph.morph($app, typo(h), { morphStyle: 'innerHTML' });
  if (F && NP && NP.prefs && NP.prefs.on) planNotifs();
  document.body.classList.toggle('noscroll', !!sheet);
}

/* ---------- actions ---------- */
async function sha(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('pepite-budget:' + s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
function exportCSV() {
  const recL = id => (RECS.find(r => r.id === id) || {}).libelle || 'supprimé';
  const rows = [['date', 'sens', 'categorie', 'enveloppe', 'montant', 'note', 'payé avec', 'avance', 'prélèvement lié', 'origine']].concat([...OPS].sort((a, b) => a.date.localeCompare(b.date)).map(o => [o.date, o.sens, catLbl(o).label, B.envOf(o, envMap()) || '', (o.sens === 'entree' ? 1 : -1) * o.montant / 100, o.note || '', o.provision ? fondsLbl(o.provision) : '', o.avance ? `${o.avance}${o.perdu ? ' (perdue)' : o.rendu ? ` (${o.rendu / 100} rendus)` : ''}` : o.avM ? `remboursement ${o.avM / 100}` : '', o.recurrenceId ? recL(o.recurrenceId) : o.chg ? 'provision pour charges' : '', o.via || '']))
    // Le plan, pour comparer avec un relevé : ce qui rentre et part chaque mois, avec le jour.
    .concat([[], ['PLAN', 'sens', 'categorie', 'fréquence', 'montant', 'libellé', 'jour', 'automatique', 'actif', '']], RECS.map(r => ['plan', r.sens, (B.CATS[r.categorie] || B.CATS_IN[r.categorie] || {}).label || r.categorie, r.frequence || 'mensuelle', (r.sens === 'entree' ? 1 : -1) * r.montant / 100, r.libelle || '', r.jour || '', isAuto(r) ? 'oui' : 'à cocher', r.actif === false ? 'non' : 'oui', '']))
    .concat([[], ['RÉGLAGES', 'épargne de précaution', F.epargne / 100, 'titres-restaurant', ticketsOn() ? ticketsSolde() / 100 : '', 'provisions', JSON.stringify(Object.fromEntries(RECS.filter(r => r.categorie === 'provision').map(r => [r.id, cagnotte(r.id)]))), '', '', '']]);
  const csv = '﻿' + rows.map(r => r.map(v => `"${String(v).replace('.', typeof v === 'number' ? ',' : '.').replace(/"/g, '""')}"`).join(';')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `pepite-budget-${today()}.csv`; a.click();
}
async function wipe() {
  jOublie();
  for (const n of ['operations', 'recurrences', 'usage']) {
    const s = await getDocs(col(n)); let b = writeBatch0(db), i = 0;
    for (const d of s.docs) { b.delete(d.ref); if (++i % 400 === 0) { await b.commit(); b = writeBatch0(db); } }
    await b.commit();
  }
  await deleteDoc0(fRef());
  subsF.forEach(f => f()); subsF = []; OPS = []; RECS = []; ob = newOb(); view = 'home';
}

const ACT = {
  pc: () => ACT.chgo(),
  tickets: () => { sheet = { t: 'tickets' }; },
  ticketsave: async () => { const v = parseEuro(sheet.v ?? inEuro(F.reglages.tickets || 0)); if (!v) return flash('Indiquez le montant reçu chaque mois.'); const j = parseEuro(sheet.j ?? inEuro(F.reglages.ticketsJour || 2500)) || 2500, s = sheet.s != null && sheet.s !== '' ? parseEuro(sheet.s) : null; if (s == null && !ticketsOn()) return flash('Indiquez le solde actuel de votre carte.'); const recale = s != null && (!ticketsOn() || s !== Math.max(0, ticketsSolde())); await updateDoc(fRef(), { 'reglages.tickets': v, 'reglages.ticketsJour': j, ...(recale ? { 'reglages.ticketsInit': s, 'reglages.ticketsD': today() } : {}) }); sheet = null; flash('Titres-restaurant enregistrés', `${eu(v, true)} par mois, à choisir dans « Payé avec » quand vous notez un repas.`); },
  ticketsoff: async () => { await updateDoc(fRef(), { 'reglages.tickets': deleteField(), 'reglages.ticketsD': deleteField(), 'reglages.ticketsJour': deleteField(), 'reglages.ticketsInit': deleteField() }); sheet = null; flash('Titres-restaurant retirés'); },
  notifs: () => { sheet = { t: 'notifs' }; if (pushState === null) checkPush(); },
  pushon: () => pushOn(),
  pushoff: () => pushOff(),
  npref: async el => { const k = el.dataset.k; NP = NP || {}; NP.prefs = { ...NPREFS, ...(NP.prefs || {}), [k]: !(NP.prefs && NP.prefs[k] !== false) }; await setDoc(NREF(), { prefs: NP.prefs }, { merge: true }); },
  admin: () => { view = 'admin'; scrollTo(0, 0); loadAdmin(); },
  adminreload: () => loadAdmin(),
  go: el => { view = el.dataset.v; sheet = null; arm = null; scrollTo(0, 0); },
  add: () => openPad(),
  close: () => { sheet = null; arm = null; showPepites(); },
  scrim: (el, e) => { if (e.target === el) { sheet = null; arm = null; } },
  calc: () => { sheet = { t: 'mois' }; ls.set('pb-calcvu', '1'); syncPepites(); },
  ppoff: () => { ls.set('pb-pp-off', '1'); },
  discret: () => { discret = !discret; ls.set('pb-discret', discret ? '1' : '0'); },
  theme: () => { theme = theme === 'dark' ? 'light' : 'dark'; ls.set('pb-theme', theme); document.documentElement.dataset.theme = theme; },
  lmode: el => { loginMode = el.dataset.v; form.err = ''; },
  reset: async () => { if (!form.email) { form.err = 'Indiquez votre e-mail, puis touchez de nouveau « Mot de passe oublié ».'; return; } try { await sendPasswordResetEmail(auth, form.email); flash('E-mail envoyé', 'Suivez le lien pour choisir un nouveau mot de passe.'); } catch (e) { form.err = 'Envoi impossible. Vérifiez l\'adresse.'; } },
  logout: async () => { await signOut(auth); view = 'home'; sheet = null; ob = null; ls.set('pb-pin', ''); pinHash = ''; unlocked = true; },
  privacy: () => { sheet = { t: 'privacy' }; },
  apropos: () => { sheet = { t: 'apropos' }; },
  install: async () => { if (!installEv) return; const e = installEv; installEv = null; e.prompt(); await e.userChoice.catch(() => {}); },
  installhow: () => { sheet = { t: 'installhow' }; },
  solde: el => { const v = solde(el.dataset.d); sheet = { t: 'solde', d: el.dataset.d, m: v != null ? inEuro(Math.abs(v)) : '', neg: v < 0 }; },
  soldeneg: () => { sheet.neg = !sheet.neg; },
  cpt: () => { sheet = { t: 'cpt', m: '', ra: {} }; },
  cptre: () => { sheet = { t: 'cpt', m: inEuro(Math.abs(sheet.res?.s || 0)), neg: (sheet.res?.s || 0) < 0, ra: sheet.ra || {} }; },
  cptlater: () => { ls.set('pb-cpt-later', B.debutMois(today())); },
  cptvoir: () => { const V = F.verif; sheet = { t: 'cpt', res: { s: V.s }, ra: Object.fromEntries(Object.entries(V.ra || {}).map(([id, v]) => [id, inEuro(v)])) }; },
  cptgo: async () => {
    const v = parseEuro(sheet.m); if (v == null || sheet.m === '') { sheet.err = 'Indiquez un montant.'; return; }
    const s = sheet.neg ? -v : v, A = attenduCompte(); sheet.res = { ...A, s }; sheet.err = '';
    await updateDoc(fRef(), { verif: { d: today(), s, att: A.att, tol: A.tol } });
  },
  cptpas: el => { sheet.ra = { ...(sheet.ra || {}), [el.dataset.id]: inEuro(Number(el.dataset.v)) }; },
  cptvp: () => { sheet.vp = !sheet.vp; },
  cptwait: async () => { const A = attenduCompte(cptReste()); await updateDoc(fRef(), { verif: { d: today(), s: sheet.res.s, att: A.att, tol: A.tol, ra: cptReste() } }); sheet = null; },
  cptfix: async el => {
    const A = { ...attenduCompte(cptReste()), s: sheet.res.s }, d = A.att - A.s, k = B.debutMois(today()); if (!(d > 0)) return;
    await updateDoc(fRef(), { verif: { d: today(), s: A.s, att: A.att, tol: A.tol } });
    if (el.dataset.v === 'precaution') { await updateDoc(fRef(), { epargne: increment(-d), 'verif.regle': 'precaution' }); sheet = null; flash(`${eu(d)} pris sur votre précaution`, `Virez-les de votre livret vers votre compte. Votre quotidien ne bouge pas.`); }
    else { await updateDoc(fRef(), { [`reports.${k}`]: increment(d), 'verif.regle': 'report' }); sheet = null; flash(`${eu(d)} retirés de votre quotidien`, A.reste - d >= 0 ? `Il vous reste ${eu(A.reste - d)} ce mois-ci : c'est ce que votre compte peut vraiment supporter.` : `Votre quotidien est à −${eu(d - A.reste)} : il faudra le rattraper d'ici la fin du mois.`); }
  },
  cptundo: async () => { const k = B.debutMois(today()); await updateDoc(fRef(), { [`reports.${k}`]: deleteField() }); sheet = null; flash('Report annulé'); },
  soldesave: async () => { const v = parseEuro(sheet.m); if (v == null) { sheet.err = 'Indiquez un montant.'; return; } await updateDoc(fRef(), { [`soldes.${sheet.d}`]: sheet.neg ? -v : v }); sheet = null; flash('Solde noté'); },
  ecartadd: async el => { const m = { start: el.dataset.m, next: B.moisSuivant(el.dataset.m) }, v = +el.dataset.v; await addDoc(col('operations'), { sens: 'sortie', montant: v, categorie: 'divers', date: B.addDays(m.next, -1), note: 'Écart avec le compte', provision: null, env: null, auteur: user.uid, creeLe: Date.now(), via: 'ecart' }); flash(`${eu(v, true)} ajoutés`, `Dans Divers, au ${B.parse(B.addDays(m.next, -1)).getDate()} ${nomMois(m.start)}.`); },
  depok: () => { ls.set('pb-dep-' + debutSuivi(), '1'); },
  essaisdel: async () => {
    if (arm !== 'essaisdel') { arm = 'essaisdel'; return; } arm = null;
    // Les jours où l'on a noté restent acquis pour la série, même si les essais sont effacés.
    const E = essais(), b = writeBatch(db); E.forEach(o => b.delete(doc(col('operations'), o.id))); b.update(fRef(), { joursVus: arrayUnion(...new Set(E.map(o => o.date))) });
    await b.commit(); ls.set('pb-dep-' + debutSuivi(), '1'); flash(`${E.length > 1 ? `${E.length} essais effacés` : 'Essai effacé'}`, 'Votre historique démarre au 1er.');
  },
  zero: async el => { await updateDoc(fRef(), { jours0: arrayUnion(el.dataset.d) }); usage('zero'); flash('Journée sans dépense notée', 'Bravo, ça compte dans votre série.'); },
  guidego: () => { sheet = { t: 'guide', i: 0 }; },
  guidenext: () => { sheet.i = Math.min(GUIDE.length - 1, (sheet.i || 0) + 1); },
  guideprev: () => { sheet.i = Math.max(0, (sheet.i || 0) - 1); },
  guideend: () => { ls.set('pb-guide6', '1'); sheet = null; syncPepites(); showPepites(); },
  pepzoom: el => { sheet = { t: 'pepzoom', id: el.dataset.id }; },
  installoff: () => { installHide = true; ls.set('pb-install-off', '1'); },
  unroute: () => { route = ''; history.replaceState(null, '', location.pathname); },
  // premier lancement
  obnext: () => { ob.err = ''; if (ob.step === 5) return finishOb(); ob.step++; saveOb(); scrollTo(0, 0); },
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
  obnmadd: el => { const mo = Number(el.dataset.mo), cur = new Date().getMonth() + 1; (ob.nm = ob.nm || []).push({ l: el.dataset.l || '', m: '', f: el.dataset.f, mo: String(el.dataset.f === 'trimestrielle' ? cur % 12 + 1 : mo), j: '1', cat: el.dataset.c }); },
  obnmdel: el => { ob.nm.splice(Number(el.dataset.i), 1); },
  rep: el => { ob.rep = ob.rep || obDefaultRep(); const k = el.dataset.k; ob.rep[k] = Math.max(0, Math.min(100, ob.rep[k] + Number(el.dataset.d))); },
  // saisie
  key: el => { padS.buf = B.padPress(padS.buf, el.dataset.k); },
  padsens: el => { padS.sens = el.dataset.v; padS.cat = null; },
  precop: async el => {
    const L = el.dataset.id.split(',').map(id => OPS.find(x => x.id === id)).filter(o => o && !o.provision); if (!L.length) return; sheet = null;
    const t = L.reduce((x, o) => x + o.montant, 0);
    for (const o of L) await updateDoc(doc(col('operations'), o.id), { provision: 'precaution', provT: Date.now() });
    await updateDoc(fRef(), { epargne: increment(-t) });
    flash(L.length > 1 ? 'Payées avec votre précaution' : 'Payée avec votre précaution', `${eu(t, true)} repris sur votre épargne de précaution : virez-les de votre livret vers votre compte. Votre quotidien n'en porte plus rien.`, { prec: L.map(o => o.id) });
  },
  precrend: async el => { const o = OPS.find(x => x.id === el.dataset.id); if (!o) return; const t = await precRendre([o]); flash('Gardée sur votre quotidien', t ? `${eu(t, true)} rendus à votre épargne de précaution.` : ''); },
  precvir: async () => { const L = precAVirer(curMois()); for (const o of L) await updateDoc(doc(col('operations'), o.id), { precVir: today() }); flash('Virement noté', 'Votre compte et votre plan sont alignés.'); },
  chqquot: async el => { for (const id of el.dataset.id.split(',')) await updateDoc(doc(col('operations'), id), { quot: true }); sheet = null; flash('Gardées sur votre quotidien', 'Pépite ne vous le proposera plus pour ces charges.'); },
  padpour: el => { padS.pour = el.dataset.k || null; padS.pick = false; return savePad('rembourse'); },
  padprov: el => { padS.prov = el.dataset.v || null; padS.provOpen = false; },
  padprovopen: () => { padS.provOpen = !padS.provOpen; padS.cadOpen = false; },
  padcadq: el => { const r = cadRec(); padS.cadQ = padS.cadQ === el.dataset.k ? null : el.dataset.k; padS.cadOpen = false; padS.cadP = ''; padS.autre = false; if (padS.cadQ) padS.prov = r && cagnotte(r.id) > 0 ? r.id : null; else if (r && padS.prov === r.id) padS.prov = null; },
  padautre: () => { padS.autre = false; },
  padcadp: el => { const v = el.dataset.v || ''; if (v === '_autre') { Object.assign(padS, { cadQ: null, cadP: '', prov: null, provOpen: false, autre: true }); } else padS.cadP = v; },
  padcadopen: () => { padS.cadOpen = !padS.cadOpen; padS.provOpen = false; },
  padav: () => { padS.av = !padS.av; if (padS.av) padS.prov = null; },
  padavq: el => { const o = OPS.find(x => x.id === el.dataset.id); if (!o) return; padS.avQui = o.avance; padS.avIds = [o.id]; padS.pick = false; return savePad('rembourse'); },
  avun: el => { const o = OPS.find(x => x.id === el.dataset.id); if (o) { sheet = null; return avRendre(o.avance, avReste(o), { ids: [o.id] }); } },
  avs: () => { sheet = { t: 'avs' }; },
  avpart: el => openPad({ sens: 'entree', cat: 'rembourse', pick: true, avId: el.dataset.id }),
  avperdu: async el => { const k = 'avperdu' + el.dataset.id; if (arm !== k) { arm = k; return; } arm = null; const o = OPS.find(x => x.id === el.dataset.id); if (!o) return; await updateDoc(doc(col('operations'), o.id), { perdu: true }); flash('Noté', `${eu(avReste(o))} comptés sur votre quotidien ${deMois(B.debutMois(o.date))}.`); if (!avOuvertes().length) sheet = null; },
  cadeau: async el => {
    const m = sheet.m, c = sheet.c || 'cadeau', v = el.dataset.v, x = v === 'tout' ? m : v === 'moitie' ? Math.round(m / 200) * 100 : 0; sheet = null;
    if (x) { await addDoc(col('operations'), { sens: 'epargne', montant: x, categorie: 'epargne', date: today(), note: `${c === 'cadeau' ? 'Cadeau' : c === 'prime' ? 'Prime' : 'Revenu en plus'} mis de côté`, provision: null, auteur: user.uid, creeLe: Date.now(), via: 'pave' }); await updateDoc(fRef(), { epargne: increment(x) }); }
    flash(x ? `${eu(x)} mis de côté` : 'Pour ce mois-ci', x === m ? 'Votre quotidien ne bouge pas.' : `${eu(m - x)} de plus à dépenser en ${nomMois(today())}.`);
  },
  paddate: el => { padS.date = el.dataset.v; },
  padall: () => { padS.all = true; },
  padcat: el => { if (padS.sens === 'entree' && el.dataset.k === 'rembourse') { padS.cat = 'rembourse'; padS.pick = true; return; } if (padS.editId) { padS.cat = el.dataset.k; return savePad(padS.cat); } return savePad(el.dataset.k); },
  padsave: () => savePad(padS.cat || (padS.sens === 'entree' ? 'autre' : 'divers')),
  editop: el => { const o = OPS.find(x => x.id === el.dataset.id); if (o) editOp(o); },
  opdel: async () => { if (arm !== 'opdel') { arm = 'opdel'; return; } const o = OPS.find(x => x.id === padS.editId); await deleteDoc(doc(col('operations'), padS.editId)); if (o?.avIds) avDefaire(o.avIds); if (o?.sens === 'epargne' && !epFige(o)) updateDoc(fRef(), { epargne: increment(-o.montant) }); { const cp = epCochePath(o); if (cp && !(cp === 'epargne' && epFige(o))) updateDoc(fRef(), { [cp]: increment(-o.montant) }); } if (stocke(o?.provision) && !(o.provision === 'precaution' && epFige(o))) updateDoc(fRef(), { [fondsPath(o.provision)]: increment(o.montant) }); arm = null; sheet = null; flash('Supprimé'); },
  // Une dépense déjà notée passe en partie (ou en entier) sur les titres-restaurant, dans la limite du solde et du plafond du jour.
  // Dépense hors budget que l'on garde sur le quotidien : on ne la propose plus, et on invite à budgéter son poste.
  horsquot: el => { const o = OPS.find(x => x.id === el.dataset.id); if (!o) return; const moy = (moyennes() || {})[o.categorie]; sheet = { t: 'hq', id: o.id, v: inEuro(moy && moy > 0 ? Math.ceil(moy / 1000) * 1000 : Math.ceil(o.montant / 1000) * 1000) }; },
  hqbud: async () => {
    const o = OPS.find(x => x.id === sheet.id), v = parseEuro(sheet.v); if (!o) return; if (!v) return flash('Indiquez un montant');
    const nv = { ...(F.reglages.budgetsCat || {}), [o.categorie]: v };
    await updateDoc(fRef(), { 'reglages.budgetsCat': nv, 'reglages.vieCourante': VIECATS.reduce((x, c) => x + (nv[c] || 0), 0) || null, ...majHabituels(nv) });
    sheet = null; flash(`${posteLbl(o.categorie)} : ${eu(v, true)} par mois`, 'Ce poste compte désormais dans votre quotidien : ses dépenses ne seront plus hors budget.');
  },
  hqrare: async () => { const o = OPS.find(x => x.id === sheet.id); if (!o) return; await updateDoc(doc(col('operations'), o.id), { quot: true }); sheet = null; flash('Gardée sur votre quotidien', 'Sans budget pour ce poste. À la prochaine dépense de ce genre, Pépite vous reposera la question.'); },
  tkno: () => { clearTimeout(toastT); toast = null; flash('Noté', 'Payée sans titres-restaurant : elle compte dans votre quotidien.'); },
  tkuse: async () => {
    const u = toast?.undo, o = u && OPS.find(x => x.id === u.id); if (!o) return; toast = null;
    const t = Math.min(o.montant, ticketsJour(o.date)); if (!t) return flash('Plus de titres-restaurant utilisables aujourd\'hui.');
    if (t === o.montant) await updateDoc(doc(col('operations'), o.id), { provision: 'tickets' });
    else { await updateDoc(doc(col('operations'), o.id), { montant: o.montant - t }); await addDoc(col('operations'), { sens: 'sortie', montant: t, categorie: o.categorie, date: o.date, note: o.note || '', provision: 'tickets', env: o.env || null, auteur: user.uid, creeLe: Date.now(), via: o.via || 'pave' }); }
    flash(`${eu(t)} en titres-restaurant`, t === o.montant ? 'Votre quotidien n\'en porte rien.' : `${eu(o.montant - t)} restent sur votre quotidien.`);
  },
  undo: async () => { const id = toast?.undo?.j; if (!id) return; toast = null; const L = J.aDefaire(journal(), id); if (await jAnnule(L)) flash('Annulé', L.length > 1 ? `${L.length} actions liées sont annulées.` : 'Tout est revenu comme avant.'); },
  jlist: () => { sheet = { t: 'journal' }; arm = null; },
  jliste: () => { sheet.id = null; arm = null; },
  jvoir: el => { sheet = { t: 'journal', id: el.dataset.id }; arm = null; },
  jun: async el => {
    if (arm !== 'jun') { arm = 'jun'; return; } arm = null;
    const T = journal(), e = T.find(x => x.id === el.dataset.id); if (!e) return;
    const L = J.aDefaire(T, e.x || e.id); sheet.id = null;
    if (await jAnnule(L)) flash(e.x ? 'Rétabli' : L.length > 1 ? `${L.length} actions annulées` : 'Action annulée', e.x ? '' : 'Vous pouvez la rétablir depuis cette liste.');
  },
  jdep: async el => { if (arm !== 'jdep') { arm = 'jdep'; return; } arm = null; const L = J.depuis(journal(), el.dataset.id); sheet.id = null; if (await jAnnule(L)) flash(`${L.length} actions annulées`, 'Votre budget est revenu à ce moment-là.'); },
  // échéances
  occok: el => confirmOcc(el.dataset.r, el.dataset.d),
  occedit: el => { const r = RECS.find(x => x.id === el.dataset.r); sheet = { t: 'occ', r, d: el.dataset.d, v: inEuro(r.montant) }; },
  occskip: () => { const { r, d } = sheet; sheet = null; return confirmOcc(r.id, d, 0); },
  occsave: () => { const v = parseEuro(sheet.v); if (v == null) return flash('Montant invalide'); const { r, d } = sheet; sheet = null; return confirmOcc(r.id, d, v); },
  epedit: () => { sheet = { t: 'ep' }; },
  epsave: async () => { const v = parseEuro(sheet.v ?? inEuro(epargne())); if (v == null) return flash('Montant invalide'); await updateDoc(fRef(), { epargne: v, epargneT: Date.now() }); sheet = null; flash('Épargne mise à jour'); },
  // historique
  htab: el => { histTab = el.dataset.v; },
  anvoir: () => { view = 'hist'; histTab = 'analyse'; an = { m: '', k: '', g: 'jour', j: '', tout: false }; window.scrollTo(0, 0); },
  ang: el => { an.g = el.dataset.v; an.j = ''; },
  anm: el => { if (!el.dataset.m) return; an.m = el.dataset.m; an.j = ''; an.tout = false; },
  anj: el => { an.j = an.j === el.dataset.j ? '' : el.dataset.j; },
  ank: el => { an.k = el.dataset.k; an.j = ''; if (an.k && moisPasses(2).length > 1) an.g = 'mois'; an.tout = false; window.scrollTo(0, 0); },
  antout: () => { an.tout = !an.tout; },
  fenv: el => { filt.env = el.dataset.v; },
  // escalier
  action: el => {
    const k = el.dataset.k, m = el.dataset.m, a = el.dataset.a;
    if (k === 'abos') sheet = { t: 'abos' };
    else if (k === 'fiche') sheet = { t: 'fiche' };
    else if (k === 'mois') sheet = { t: 'mois' };
    else if (k === 'provch') ACT.chgo();
    else if (k === 'chvir') { const P = provCh(); return P && (P.charges || []).length ? ACT.chvir() : ACT.chgo(); }
    else updateDoc(fRef(), { [`escalier.${m}.actions.${a}`]: today() });
  },
  fiche: () => { sheet = { t: 'fiche' }; },
  abos: () => { sheet = { t: 'abos' }; },
  fichelu: async () => { await updateDoc(fRef(), { 'escalier.m3.actions.fiche': today() }); sheet = null; },
  abosok: async () => { await updateDoc(fRef(), { 'escalier.m1.actions.abos': today() }); sheet = null; },
  moisset: el => { updateDoc(fRef(), { 'reglages.moisCoussin': Number(el.dataset.v) }); },
  moisok: async () => { await updateDoc(fRef(), { 'escalier.m3.actions.mois': today() }); sheet = null; },
  // réglages
  recs: el => { sheet = { t: 'recs', f: el?.dataset?.v || sheet?.f || 'sortie' }; arm = null; },
  cadgo: () => cadOuvre(),
  cadnon: () => { updateDoc0(fRef(), { 'reglages.cadVu': today() }).catch(console.error); flash('C\'est noté', 'Vous le retrouverez dans Mon plan, « Ajouter une provision ».'); },
  cadplus: el => { const k = KB.find(x => x.id === el.dataset.k); sheet.cad.P.push(cadPers(k ? { kid: k.id, l: k.l, j: k.j, mo: k.mo } : {})); },
  cadmoins: el => { sheet.cad.P.splice(Number(el.dataset.i), 1); if (!sheet.cad.P.length) sheet.cad.P.push(cadPers()); },
  cadcopie: () => { const [a, ...R] = sheet.cad.P; for (const x of R) if (!x.aE && !x.fE && !x.nE) Object.assign(x, { aE: a.aE, fE: a.fE, nE: a.nE }); },
  cadsave: () => cadSave(),
  caddel: async () => { if (arm !== 'caddel') { arm = 'caddel'; return; } arm = null; await deleteDoc(doc(col('recurrences'), sheet.rid)); sheet = null; flash('Provision supprimée'); },
  cadnote: el => {
    const r = cadRec(), k = el.dataset.k, e = r && B.evtCadeaux(r.cad.P, B.addDays(today(), -14), B.addDays(today(), 46)).find(x => x.k === k); if (!e) return;
    // Cadeau, courses pour la fête, déco… : on choisit la catégorie, la dépense reste rattachée à l'événement et payée par la provision.
    openPad({ cadQ: k, note: e.noel ? 'Noël' : `Anniversaire ${dePrenom(e.l || '')}`, prov: cagnotte(r.id) > 0 ? r.id : null });
  },
  caddeja: el => { sheet = { t: 'caddeja', k: el.dataset.k, sel: {} }; },
  cadsel: el => { sheet.sel[el.dataset.id] = !sheet.sel[el.dataset.id]; },
  caddejaok: async () => {
    const k = sheet.k, ids = Object.keys(sheet.sel).filter(i => sheet.sel[i]); if (!cadRec() || !ids.length) { sheet = null; return; }
    for (const id of ids) await updateDoc(doc(col('operations'), id), { cad: k });
    sheet = null; await cadPayer(k);
  },
  cadpayer: el => cadPayer(el.dataset.k),
  cadfait: async el => { if (arm !== 'cadfait' + el.dataset.k) { arm = 'cadfait' + el.dataset.k; return; } arm = null; const r = cadRec(); if (!r) return; await updateDoc(doc(col('recurrences'), r.id), { [`cad.faits.${el.dataset.k}`]: today() }); flash('Tout est payé', 'La carte revient l\'an prochain.'); },
  recedit: el => { const r = RECS.find(x => x.id === el.dataset.id); if (!r) return; if (r.cad) return cadOuvre(); sheet = { t: 'rec', back: el.dataset.b || 'recs', r: { ...r, m: inEuro(r.montant), ...(estCh(r) ? { charges: (r.charges || []).map(c => ({ ...c, mE: inEuro(c.m) })) } : {}) } }; if (estCh(r) && !(r.charges || []).length) sheet.r.charges = [{ id: newId(), l: '', mE: '', f: 'trimestrielle', mo: new Date().getMonth() + 1, j: 1, cat: 'logement' }]; },
  chgo: () => { const P = provCh(); if (P) return ACT.recedit({ dataset: { id: P.id, b: 'plan' } }); sheet = { t: 'rec', back: 'plan', r: { sens: 'sortie', libelle: 'Provision pour charges', m: '', categorie: 'provision', frequence: 'mensuelle', jour: 1, actif: true, auto: false, pourCharges: true, init: F.reglages.pc && F.reglages.pc.init ? inEuro(F.reglages.pc.init) : '', charges: [{ id: newId(), l: '', mE: '', f: 'trimestrielle', mo: new Date().getMonth() + 1, j: 1, cat: 'logement' }] } }; },
  provnew: () => { sheet = { t: 'provnew' }; },
  sortnew: () => { sheet = { t: 'sortnew' }; },
  subies: () => { sheet = { t: 'subies' }; },
  epanew: () => { sheet = { t: 'epanew' }; },
  chdbl: async el => { const r = RECS.find(x => x.id === el.dataset.id); if (!r) return; if (arm !== 'chdbl' + r.id) { arm = 'chdbl' + r.id; return flash('Touchez encore pour retirer', `« ${r.libelle} » sortira de ce qui part tout seul.`); } arm = null; await deleteDoc(doc(col('recurrences'), r.id)); flash('Retiré', 'Vos charges trimestrielles ne sont plus comptées qu\'une fois, dans votre provision.'); },
  chdblno: () => { ls.set('pb-dbl-non', [...(ls.get('pb-dbl-non', '') || '').split(',').filter(Boolean), ...chDoublons().map(r => r.id)].join(',')); },
  chadd: () => { sheet.r.charges = [...(sheet.r.charges || []), { id: newId(), l: '', mE: '', f: 'trimestrielle', mo: new Date().getMonth() + 1, j: 1, cat: 'divers' }]; },
  chdel: el => { const k = 'chdel' + el.dataset.i; if (arm !== k) { arm = k; return flash('Touchez encore pour retirer cette charge'); } arm = null; sheet.r.charges = (sheet.r.charges || []).filter((_, i) => i !== Number(el.dataset.i)); },
  chnon: async () => { await updateDoc(fRef(), { 'escalier.mc.sans': today() }); sheet = null; flash('Noté', 'Si une charge de ce genre arrive, créez votre provision dans Mon plan.'); },
  chvir: async () => { const P = provCh(); if (!P) return; await updateDoc(doc(col('recurrences'), P.id), { manuel: false, vir: today(), virM: P.montant }); flash('Virement noté', 'Pépite ne vous le redemandera plus.'); },
  chdeja: async el => { const P = provCh(); if (!P) return; const k = `${el.dataset.c}|${el.dataset.d}`, L = P.deja || [], on = L.includes(k); await updateDoc(doc(col('recurrences'), P.id), { deja: on ? L.filter(x => x !== k) : [...L, k] }); flash(on ? 'Annulé' : 'Notée comme déjà payée', on ? '' : 'Pépite ne la comptera pas une deuxième fois.'); },
  chpaye: async el => {
    const P = provCh(), c = ((P && P.charges) || []).find(x => x.id === el.dataset.c), d = el.dataset.d; if (!c) return;
    const manque = Math.max(0, c.m - Math.max(0, cagnotte(P.id)));
    if (manque && !el.dataset.s) { sheet = { t: 'chman', c: c.id, d, manque }; return; }
    return chPayer(P, c, d, manque, el.dataset.s);
  },
  chmig: async () => {
    const bl = blocRecs(); if (!bl.length) return;
    const P = provCh(), L = [...((P && P.charges) || []), ...bl.map(recCh)], mens = chMens(L), b = writeBatch(db);
    let rid = P && P.id;
    if (P) b.update(doc(col('recurrences'), P.id), { charges: L, pourCharges: true, montant: mens });
    else { const ref = doc(col('recurrences')); rid = ref.id; b.set(ref, { libelle: 'Provision pour charges', sens: 'sortie', montant: mens, categorie: 'provision', frequence: 'mensuelle', jour: F.reglages.jourPaie || 1, actif: true, manuel: true, pourCharges: true, charges: L, creeLe: Date.now() }); }
    for (const r of bl) b.delete(doc(col('recurrences'), r.id));
    // Les paiements déjà validés restent rattachés à leur charge (ils comptent sur le quotidien du mois où ils sont passés).
    for (const o of OPS) { const r = bl.find(x => x.id === o.recurrenceId); if (r) b.update(doc(col('operations'), o.id), { recurrenceId: deleteField(), chg: r.id, occ: o.occ || occProche(r, o.date) }); }
    if (F.reglages.pc) { const up = { 'reglages.pc': deleteField() }; if (!P && F.reglages.pc.init) up[`provisions.${rid}`] = F.reglages.pc.init; b.update(fRef(), up); }
    await b.commit(); sheet = null;
    flash('Rangées dans votre provision pour charges', `${eu(mens, true)} à mettre de côté chaque mois. Elles ne sont plus dans ce qui part tout seul.`);
  },
  recnew: el => { const v = el.dataset.v, ep = v === 'epargne', s = ep ? 'sortie' : v; sheet = { t: 'rec', back: ep ? 'plan' : sheet?.t === 'abos' ? 'abos' : 'recs', r: { sens: s, libelle: el.dataset.l || '', m: el.dataset.m || '', categorie: el.dataset.c || (ep ? 'livret' : s === 'entree' ? 'salaire' : 'logement'), frequence: 'mensuelle', jour: s === 'entree' || ep ? F.reglages.jourPaie : 1, actif: true, ...(ep ? { auto: false } : {}) } }; },
  recsave: async () => {
    const r = sheet.r, isCh = estCh(r), ch = isCh ? (r.charges || []).filter(c => parseEuro(c.mE)).map(c => ({ id: c.id || newId(), l: (c.l || '').trim() || 'Charge', m: parseEuro(c.mE), f: c.f === 'annuelle' ? 'annuelle' : 'trimestrielle', mo: Number(c.mo) || 1, j: Number(c.j) || 1, cat: c.cat || 'divers' })) : null;
    const m = isCh && ch.length ? chMens(ch) : parseEuro(r.m);
    if (!m) return flash(isCh ? 'Indiquez au moins une charge et son montant' : 'Indiquez un montant');
    const data = { libelle: (r.libelle || '').trim() || (B.CATS[r.categorie] || B.CATS_IN[r.categorie] || {}).label || 'Opération', sens: r.sens, montant: m, categorie: r.categorie, frequence: r.frequence || 'mensuelle', jour: Number(r.jour) || 1, mois: Number(r.mois) || new Date().getMonth() + 1, actif: !r.pause && r.actif !== false ? true : false, estPaie: !!r.estPaie };
    if ('pause' in r) data.actif = !r.pause;
    if (data.categorie === 'provision' && !isCh) { data.ic = r.ic || provIc(data.libelle); if ('subie' in r) data.subie = !!r.subie; }
    data.manuel = !('auto' in r ? r.auto : isAuto(r));
    if (isCh) { data.frequence = 'mensuelle'; if (ch.length) { data.charges = ch; data.pourCharges = true; } }
    // Virement automatique déclaré : on retient son montant, pour signaler s'il faut l'ajuster quand les charges changent.
    if (data.categorie === 'provision' && !data.manuel && (!r.id || (RECS.find(x => x.id === r.id) || {}).manuel !== false || r.virM == null)) { data.vir = today(); data.virM = data.montant; }
    if (data.estPaie) for (const x of RECS) if (x.estPaie && x.id !== r.id) await updateDoc(doc(col('recurrences'), x.id), { estPaie: false });
    let rid = r.id;
    const cur0 = curMois().start, o0 = r.id ? RECS.find(x => x.id === r.id) : null, qd = quandHtml(r, isCh) ? (r.quand || (B.occurrences({ ...r, jour: Number(r.jour) || 1, actif: true, debut: null }, cur0, B.moisSuivant(cur0))[0] <= today() ? 'suiv' : 'ce')) : null;
    const nv0 = !r.id || !!(o0 && ((o0.debut && o0.debut > cur0) || (o0.creeLe && B.key(new Date(o0.creeLe)) >= cur0)));
    const qd2 = qd && r.id && nv0 ? (r.quand || (o0.debut > cur0 ? 'suiv' : 'ce')) : qd;
    if (qd2 && nv0) { if (qd2 === 'suiv') data.debut = B.moisSuivant(cur0); else if (r.id) data.debut = deleteField(); else if (B.estEpargne(data)) data.debut = cur0; } // une épargne créée ce mois-ci ne réclame pas le mois d'avant
    else if (qd && r.id) data.avant = qd === 'suiv' ? { montant: (o0.avant && o0.avant.des > cur0 ? o0.avant.montant : o0.montant), des: B.moisSuivant(cur0) } : deleteField();
    const mp = moisPasse(r), vM = mp ? (r.mMois != null ? parseEuro(r.mMois) : (mp.o ? mp.o.montant : r.montant)) : null;
    if (r.id) await updateDoc(doc(col('recurrences'), r.id), { ...data, lisse: deleteField() }); else rid = (await addDoc(col('recurrences'), { ...data, creeLe: Date.now() })).id;
    // 0 € : prélèvement pas effectué ce mois-ci (ex. taxe foncière mensualisée, soldée avant décembre).
    if (mp && vM != null) { if (mp.o) { if (mp.o.montant !== vM) await updateDoc(doc(col('operations'), mp.o.id), { montant: vM }); } else if (vM !== data.montant) await addDoc(col('operations'), { sens: 'sortie', montant: vM, categorie: data.categorie, date: mp.d, occ: mp.d, recurrenceId: rid, via: 'auto', note: data.libelle, auteur: user.uid, creeLe: Date.now() }); }
    if (isCh && (!r.id || F.reglages.pc)) await updateDoc(fRef(), { ...(!r.id && parseEuro(r.init) ? { [`provisions.${rid}`]: parseEuro(r.init) } : {}), ...(F.reglages.pc ? { 'reglages.pc': deleteField() } : {}) });
    if (isCh && ch.length) await rattacher(ch, rid);
    const G = aboGlobal();
    if (!r.id && G && data.categorie === 'abonnements' && data.libelle !== G.libelle) {
      const reste = G.montant - Math.round(B.mensuel(data));
      if (reste > 0) await updateDoc(doc(col('recurrences'), G.id), { montant: reste }); else await deleteDoc(doc(col('recurrences'), G.id));
      sheet = { t: 'abos' };
      return flash(`${data.libelle} ajouté`, reste > 0 ? `Il reste ${eu(reste)} non détaillés dans « ${G.libelle} ».` : 'Tous vos abonnements sont détaillés : la ligne globale est retirée.');
    }
    if (data.estPaie && data.frequence === 'mensuelle' && data.jour !== F.reglages.jourPaie) await updateDoc(fRef(), { 'reglages.jourPaie': data.jour });
    sheet = sheet.back === 'plan' ? null : { t: sheet.back === 'abos' ? 'abos' : 'recs', f: sheet.r.sens }; flash('Enregistré');
  },
  recprov: () => { const r = sheet.r; Object.assign(r, { ic: r.categorie === 'impots' ? '🏛️' : provIc(r.libelle), categorie: 'provision', auto: true, frequence: 'mensuelle' }); },
  recbut: el => { if (PROV_BUTS[Number(el.dataset.i)][1] === '🎄' && !sheet.r.id && !cadRec()) return cadOuvre(); const [l, ic] = PROV_BUTS[Number(el.dataset.i)], r = sheet.r; const avant = PROV_BUTS.some(([x]) => x === r.libelle); r.ic = ic; if (!r.libelle || avant) r.libelle = l === 'Un autre projet' ? '' : l; },
  recfam: () => { sheet.r.famOn = true; },
  recdel: async () => { if (arm !== 'recdel') { arm = 'recdel'; return; } await deleteDoc(doc(col('recurrences'), sheet.r.id)); arm = null; sheet = sheet.back === 'plan' ? null : { t: sheet.back === 'abos' ? 'abos' : 'recs', f: sheet.r.sens }; },
  quot: () => { sheet = { t: 'quot', q: vcFromF() }; },
  mois: () => { sheet = { t: 'mois' }; },
  ptvert: async el => { await updateDoc(fRef(), { [`points.${el.dataset.m}.vert`]: el.dataset.v === '1' }); },
  ptbonus: async el => { const v = Number(el.dataset.v), k = el.dataset.m; await addDoc(col('operations'), { sens: 'epargne', montant: v, categorie: 'epargne', date: today(), note: `Reste ${deMois(k)}`, auteur: user.uid, creeLe: Date.now(), via: 'mois' }); await updateDoc(fRef(), { epargne: increment(v), [`points.${k}.bonus`]: v }); flash(`${eu(v, true)} de plus sur votre épargne`); },
  ptfin: async el => { const k = el.dataset.m, up = { [`points.${k}.fait`]: today(), [`points.${k}.v`]: 2 };
    // Un versement déjà coché ce mois-là est déjà dans l'épargne. Les provisions, elles, se remplissent au jour du versement (syncProv).
    const autoPrec = recsDe(moisDe(k), lignesEp()).filter(r => isAuto(r) && (B.FAMILLES[r.categorie] || {}).precaution && !OPS.some(o => o.recurrenceId === r.id && (o.occ || o.date) >= k && (o.occ || o.date) < B.moisSuivant(k))).reduce((x, r) => x + B.mensuel(r), 0);
    if (autoPrec && !(points()[k] || {}).autoEp) { up.epargne = increment(autoPrec); up[`points.${k}.autoEp`] = autoPrec; }
    const ch = ptChoisis(ajusts()), ex = ptExc(ajusts());
    if (ex.length) up[`points.${k}.exc`] = ex.map(a => a.k);
    if (ch.length) { up[`points.${k}.ajuste`] = true; const bc = { ...(F.reglages.budgetsCat || {}) }; for (const a of ch) bc[a.k] = a.prop; Object.assign(up, majHabituels(bc)); up['reglages.budgetsCat'] = bc; up['reglages.vieCourante'] = VIECATS.reduce((x, c) => x + (bc[c] || 0), 0) || null; }
    await updateDoc(fRef(), up); ptSel = {}; flash(ch.length ? `${ch.length > 1 ? `${ch.length} budgets ajustés` : 'Budget ajusté'}` : 'Point du mois fait', 'À dans un mois.'); },
  ptsel: el => { ptSel[el.dataset.k] = el.dataset.v; },
  quotsave: async () => { const vc = sheet.q, nv = vcToCents(vc); await updateDoc(fRef(), { 'reglages.vieCourante': vcTotal(vc) ?? null, 'reglages.budgetsCat': nv, ...majHabituels(nv) }); F.reglages.budgetsCat = nv; sheet = null; flash('Enregistré', 'Votre plan et votre diagnostic sont à jour.'); },
  sante: () => { view = 'diag'; sheet = null; ls.set('pb-santevu', '1'); syncPepites(); showPepites(); scrollTo(0, 0); },
  diag: () => { sheet = null; view = 'diag'; ls.set('pb-santevu', '1'); syncPepites(); showPepites(); scrollTo(0, 0); },
  fqui: el => { filt.qui = el.dataset.v; },
  espace: el => { if (el.dataset.v !== fid()) changerEspace(el.dataset.v); },
  foyer: () => { sheet = { t: 'foyer', nom: null }; },
  cagnotte: () => { usage('cagClic'); window.open(lienCag('reglages'), '_blank', 'noopener'); },
  invitoui: el => { usage('cagClic'); updateDoc0(fRef(), { 'cagProp.fin': true }).catch(console.error); window.open(lienCag(el.dataset.id.split('-')[0]), '_blank', 'noopener'); },
  dblret: async el => {
    const x = doublons().find(y => y.k === el.dataset.k && y.r.id === el.dataset.id); if (!x) return;
    await updateDoc(fRef(), { [x.prov ? `provisions.${x.r.id}` : 'epargne']: increment(-x.v), [`points.${x.k}.dbl.${x.r.id}`]: 'retire' });
    flash(`${eu(x.v, true)} retirés`, `${x.r.libelle} : le montant est corrigé.`);
  },
  dblok: async el => { await updateDoc(fRef(), { [`points.${el.dataset.k}.dbl.${el.dataset.id}`]: 'ok' }); flash('C\'est noté', 'Rien ne change.'); },
  invitnon: () => { updateDoc0(fRef(), { 'cagProp.fin': true }).catch(console.error); },
  invitstop: () => { updateDoc0(fRef(), { 'cagProp.fin': true, 'cagProp.stop': true }).catch(console.error); flash('C\'est noté', 'Pépite Cagnotte reste accessible depuis les réglages.'); },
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
  bhab: async el => {
    const k = el.dataset.k, x = baisses().find(y => y.k === k); if (!x) return;
    const c = objCalc(), manque = c ? Math.max(0, c.O - (c.capacite - (x.hab - x.v))) : 0;
    await updateDoc(fRef(), { [`reglages.budgetsCat.${k}`]: x.hab, [`reglages.base0.${k}`]: deleteField() });
    if (sheet?.t === 'quot') sheet.q[k] = inEuro(x.hab);
    flash(`${posteLbl(k)} : ${eu(x.hab, true)}`, manque ? `Pour votre objectif d'épargne, il manque maintenant ${eu(manque, true)} par mois.` : 'Votre objectif d\'épargne tient toujours.');
  },
  objzero: el => { if (objD) objD.v[el.dataset.k] = '0'; },
  objreset: () => { objD = null; },
  objprop: () => { const c = objCalc(); if (c && objD) for (const p of c.pistes) objD.v[p.cat] = inEuro(p.cible) || '0'; },
  objsave: async () => {
    const c = objCalc(); if (!c || !objD) return;
    const { L, trouve } = objBrouillon(c), b0 = F.reglages.base0 || {}, ch = L.filter(x => x.ok && x.v !== x.base);
    if (!ch.length) return;
    await updateDoc(fRef(), { ...Object.fromEntries(ch.map(x => [`reglages.budgetsCat.${x.k}`, x.v])), ...majHabituels({ ...(F.reglages.budgetsCat || {}), ...Object.fromEntries(ch.map(x => [x.k, x.v])) }) });
    objD = null;
    flash(trouve > 0 ? `${eu(trouve, true)} trouvés par mois` : 'Budgets enregistrés', ch.some(x => !x.v) ? 'Un poste à zéro : au point du mois, vous pourrez le remettre.' : 'Votre plan et votre diagnostic sont à jour.');
  },


  impok: el => { const o = sheet?.L?.[+el.dataset.i]; if (o) o.ok = !o.ok; },
  impgo: () => impEnregistre(),
  // Les fiches lues donnent leur pépite tout de suite (elle s'affiche à la fermeture), sans attendre une autre saisie.
  familles: () => { sheet = { t: 'familles' }; ls.set('pb-famvu', '1'); syncPepites(); },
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
  if (F) jOuvre();
  try { await f(el, e); } catch (err) { console.error(err); flash('Oups, une erreur est survenue.'); }
  if (jAct && !jAct.l && !jAct.u && jAct.c.some(c => c.k === 'del')) flash('Supprimé'); // jamais de suppression sans « Annuler » à portée
  jFlush();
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
  if (root === 'rec') { if (!sheet?.r) return; if (rest.length > 1) { setPath(sheet.r, rest.join('.'), v); if (live || commit) render(); return; } sheet.r[rest[0]] = v; if (live || (commit && rest[0] === 'm')) render(); return; }
  if (root === 'quot') { sheet.q[rest[0]] = v; if (commit) render(); return; }
  if (root === 'env' && sheet?.e) { setPath(sheet.e, rest.join('.'), v); if (commit && rest[0] === 'vc') { sheet.e.vir = inEuro(envProp()) || '0'; render(); } return; }
  if (root === 'imp' && sheet?.L) { const o = sheet.L[+rest[0]]; if (o) o[rest[1]] = v; return; }
  if (root === 'sheet') { if (!sheet) return; if (rest.length > 1) { setPath(sheet, rest.join('.'), v); if (live || commit) render(); return; } sheet[rest[0]] = v; if (live) render(); return; }
  if (root === 'objd' && objD) { objD.v[rest[0]] = v; clearTimeout(objT); if (commit) render(); else objT = setTimeout(render, 350); return; }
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
document.addEventListener('visibilitychange', () => { if (document.hidden) jFlush(); else if (F) render(); });

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
render();
