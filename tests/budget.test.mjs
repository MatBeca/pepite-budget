import assert from 'node:assert/strict';
import * as B from '../budget.js';

// Cycle de paie : paie le 5, aujourd'hui le 24 octobre (mois de 31 jours)
let c = B.cycleOf('2026-10-24', 5);
assert.deepEqual(c, { start: '2026-10-05', next: '2026-11-05' });
assert.equal(B.diffDays('2026-10-24', c.next), 12);
assert.deepEqual(B.cycleOf('2026-10-05', 5), { start: '2026-10-05', next: '2026-11-05' });
assert.deepEqual(B.cycleOf('2026-10-04', 5), { start: '2026-09-05', next: '2026-10-05' });
assert.deepEqual(B.cycleOf('2026-02-15', 31), { start: '2026-01-31', next: '2026-02-28' });
assert.deepEqual(B.cycleOf('2026-02-15', 1, 'mois'), { start: '2026-02-01', next: '2026-03-01' });

// Occurrences
assert.deepEqual(B.occurrences({ jour: 1 }, '2026-10-05', '2026-11-05'), ['2026-11-01']);
assert.deepEqual(B.occurrences({ jour: 31 }, '2026-02-01', '2026-03-01'), ['2026-02-28']);
assert.deepEqual(B.occurrences({ frequence: 'annuelle', jour: 15, mois: 3 }, '2026-02-20', '2026-03-20'), ['2026-03-15']);
assert.deepEqual(B.occurrences({ frequence: 'annuelle', jour: 15, mois: 3 }, '2026-04-01', '2026-05-01'), []);
assert.deepEqual(B.occurrences({ frequence: 'trimestrielle', jour: 10, mois: 1 }, '2026-01-01', '2026-12-31'), ['2026-01-10', '2026-04-10', '2026-07-10', '2026-10-10']);
assert.deepEqual(B.occurrences({ frequence: 'hebdomadaire', jour: 3 }, '2026-11-01', '2026-11-15'), ['2026-11-04', '2026-11-11']);

// Exemple du cahier des charges : 1 240 €, loyer 750 € le 1er non confirmé, épargne 100 € à faire, le 24, paie le 5 -> 32 €
const F = { ancrage: { solde: 124000, ts: new Date(2026, 9, 3).getTime() }, reglages: { jourPaie: 5, cycle: 'paie', virement: 10000, repartition: { essentiel: 50, plaisir: 30, avenir: 20 } } };
const recs = [{ id: 'loyer', sens: 'sortie', montant: 75000, jour: 1, categorie: 'logement' }, { id: 'paie', sens: 'entree', montant: 250000, jour: 5, estPaie: true, categorie: 'salaire' }];
const r = B.chiffreDuJour({ F, ops: [], recs, today: '2026-10-24', rituel: {} });
assert.equal(r.jours, 12); assert.equal(r.aVenir, 75000); assert.equal(r.parJour, 3200);
// Loyer confirmé : il est déjà sorti du solde et ne compte plus à venir
const ops = [{ sens: 'sortie', montant: 75000, recurrenceId: 'loyer', occ: '2026-11-01', date: '2026-10-25', creeLe: new Date(2026, 9, 25).getTime() }];
const r2 = B.chiffreDuJour({ F, ops, recs, today: '2026-10-24', rituel: { epargne: true } });
assert.equal(r2.solde, 49000); assert.equal(r2.aVenir, 0); assert.equal(r2.parJour, 4000);
// Négatif : arrondi vers le bas
const r3 = B.chiffreDuJour({ F: { ...F, ancrage: { solde: 50000, ts: F.ancrage.ts } }, ops: [], recs, today: '2026-10-24', rituel: {} });
assert.ok(r3.parJour < 0);

// Mensualisation et budgets
assert.equal(B.mensuel({ montant: 120000, frequence: 'annuelle' }), 10000);
assert.equal(B.revenusMensuels(recs), 250000);
assert.deepEqual(B.budgets(F, recs), { essentiel: 125000, plaisir: 75000, avenir: 50000 });
assert.equal(B.besoinMensuel(F, recs), 125000);

// Pavé
let b = ''; for (const k of ['6', '2', ',', '5']) b = B.padPress(b, k);
assert.equal(b, '62,5'); assert.equal(B.toCents(b), 6250);
assert.equal(B.toCents('0,05'), 5); assert.equal(B.padPress('12,34', '9'), '12,34'); assert.equal(B.padPress('0', '7'), '7');

// Séries
const days = ['2026-11-01', '2026-11-02', '2026-11-03', '2026-11-05'].map(d => ({ sens: 'sortie', date: d, categorie: 'courses', montant: 100 }));
assert.equal(B.serieMax(days), 3); assert.equal(B.serieActuelle(days, '2026-11-05'), 1); assert.equal(B.serieActuelle(days, '2026-11-04'), 3);
// Inscription en cours de cycle : les échéances passées et l'épargne du cycle sont déjà dans le solde de départ
const F2 = { ...F, ancrage: { solde: 124000, ts: new Date(2026, 10, 28, 10).getTime() } };
const recs2 = [...recs, { id: 'ener', sens: 'sortie', montant: 9000, jour: 10 }];
const r4 = B.chiffreDuJour({ F: F2, ops: [], recs: recs2, today: '2026-11-28', rituel: {} });
assert.equal(r4.aVenir, 75000); assert.equal(r4.epargneAFaire, 0); assert.equal(r4.jours, 7); assert.equal(r4.parJour, Math.floor((124000 - 75000) / 7 / 100) * 100);
assert.equal(B.pending(recs2, [], '2026-11-05', '2026-12-05', '2026-11-28').length, 1);
// Loyer du 1er décembre oublié : le 6 décembre, il compte encore dans le reste à engager
const r5 = B.chiffreDuJour({ F: F2, ops: [], recs, today: '2026-12-06', rituel: { epargne: true } });
assert.equal(r5.aVenir, 75000 + 75000); // 1er décembre oublié + 1er janvier
// Un jour déclaré sans dépense ne casse pas la série
assert.equal(B.serieMax(days, ['2026-11-04']), 5); assert.equal(B.serieActuelle(days, '2026-11-05', ['2026-11-04']), 5);
// Un second revenu attendu avant la paie principale compte dans le reste pour vivre
const recs3 = [...recs, { id: 'loyerp', sens: 'entree', montant: 62000, jour: 12 }];
const r6 = B.chiffreDuJour({ F, ops: [], recs: recs3, today: '2026-10-24', rituel: {} });
assert.equal(r6.entrees, 62000); // le loyer du 12 octobre n'a pas été noté : il est encore attendu
const r7 = B.chiffreDuJour({ F, ops: [], recs: [...recs, { id: 'sal2', sens: 'entree', montant: 180000, jour: 1 }], today: '2026-10-24', rituel: {} });
assert.equal(r7.entrees, 180000); assert.equal(r7.parJour, Math.floor((124000 + 180000 - 85000) / 12 / 100) * 100);
// Suivi au mois civil : la paie du 28 finance le mois suivant, celle du 3 son propre mois
assert.equal(B.dateSuivi({ sens: 'entree', categorie: 'salaire', date: '2026-11-28' }), '2026-12-01');
assert.equal(B.dateSuivi({ sens: 'entree', categorie: 'salaire', date: '2026-12-03' }), '2026-12-03');
assert.equal(B.dateSuivi({ sens: 'epargne', via: 'rituel', date: '2026-12-31' }), '2027-01-01');
assert.equal(B.dateSuivi({ sens: 'sortie', categorie: 'courses', date: '2026-11-28' }), '2026-11-28');
assert.equal(B.debutMois('2026-11-28'), '2026-11-01'); assert.equal(B.moisPrecedent('2026-01-15'), '2025-12-01');
// Réajustement : courses dépassées, santé sans budget, sorties non notées laissées tranquilles
const nov = { start: '2026-11-01', next: '2026-12-01' }, oct = { start: '2026-10-01', next: '2026-11-01' };
const opsA = [['2026-11-03', 70000, 'courses'], ['2026-11-20', 64000, 'courses'], ['2026-10-10', 126000, 'courses'], ['2026-11-12', 4500, 'sante'], ['2026-11-15', 2000, 'loisirs']].map(([date, montant, categorie]) => ({ sens: 'sortie', date, montant, categorie }));
const aj = B.ajustements(opsA, { courses: 120000, sorties: 20000 }, [nov, oct], ['courses', 'sante', 'sorties', 'loisirs']);
assert.deepEqual(aj.map(a => [a.k, a.dep, a.prop]), [['courses', 134000, 130000], ['sante', 4500, 2000]]);
// Bilan santé
const s1 = B.sante({ rev: 400000, credits: 150000, essentiel: 180000, epargne: 60000, coussin: 500000, besoin: 200000, moisCoussin: 3, decouvert: 0 });
assert.deepEqual(s1.map(x => x.niv), ['orange', 'rouge', 'vert', 'orange', 'vert']);
assert.equal(s1[1].v, 37.5); assert.equal(s1[0].v, 2.5);
// Diagnostic : 6 000 € de revenus, 2 700 € prélevés dont 300 € d'épargne des enfants et 100 € d'abonnements, 1 500 € de quotidien
const dg = B.diagnostic({ rev: 600000, prelEss: 230000, prelPlaisir: 10000, engage: 30000, quotEss: 120000, quotPlaisir: 30000 });
assert.equal(dg.reste, 180000); assert.deepEqual(dg.pct, { essentiel: 58, plaisir: 7, avenir: 5, reste: 30 });
assert.deepEqual(dg.profils.map(p => [p.id, p.vir, p.etat]), [['petit', 30000, 'ok'], ['moyen', 90000, 'ok'], ['gros', 150000, 'ok']]);
assert.equal(dg.reco, 'gros');
const dg2 = B.diagnostic({ rev: 300000, prelEss: 160000, prelPlaisir: 5000, engage: 0, quotEss: 80000, quotPlaisir: 30000 });
assert.deepEqual(dg2.profils.map(p => [p.id, p.vir, p.manque, p.etat]), [['petit', 30000, 5000, 'effort'], ['moyen', 60000, 35000, 'effort'], ['gros', 90000, 65000, 'hors']]);
assert.equal(dg2.reco, 'petit');
assert.deepEqual(B.repartitionPour(dg, 30), { essentiel: 60, plaisir: 10, avenir: 30 });
assert.deepEqual(B.repartitionPour(dg2, 20), { essentiel: 80, plaisir: 0, avenir: 20 });
// Chiffre du jour à partir du plan : 6 000 − 2 700 − 900 = 2 400 € ; le 10 novembre, 700 € notés → 1 700 € sur 21 jours
const opsP = [{ sens: 'sortie', montant: 70000, categorie: 'courses', date: '2026-11-04' }, { sens: 'sortie', montant: 999900, categorie: 'logement', date: '2026-11-01', recurrenceId: 'x', via: 'auto' }, { sens: 'entree', montant: 600000, categorie: 'salaire', date: '2026-11-01' }, { sens: 'entree', montant: 15000, categorie: 'prime', date: '2026-11-08' }];
const cm = B.chiffreDuMois({ rev: 600000, prel: 270000, epargne: 90000, ops: opsP, today: '2026-11-10', catsRevenus: ['salaire'] });
assert.equal(cm.budget, 240000); assert.equal(cm.depenses, 70000); assert.equal(cm.entrees, 15000); assert.equal(cm.reste, 185000); assert.equal(cm.jours, 21); assert.equal(cm.parJour, 8800);
// Inscription le 28 novembre : 3 jours sur 30 du quotidien prévu
const ci = B.chiffreDuMois({ rev: 600000, prel: 270000, epargne: 90000, ops: [], today: '2026-11-28', depuis: '2026-11-28' });
assert.equal(ci.budget, 24000); assert.equal(ci.parJour, 8000);
// Inscription le 22 : une dépense du 5 (avant l'inscription) ne vient pas creuser le quotidien compté sur 9 jours
const cp = B.chiffreDuMois({ rev: 600000, prel: 270000, epargne: 90000, ops: [{ sens: 'sortie', montant: 60000, categorie: 'courses', date: '2026-11-05' }, { sens: 'sortie', montant: 3000, categorie: 'courses', date: '2026-11-23' }], today: '2026-11-28', depuis: '2026-11-22' });
assert.equal(cp.budget, 72000); assert.equal(cp.depenses, 3000); assert.equal(cp.reste, 69000);
// Avis détaillé : 6 000 € de revenus, 2 400 € de crédits, coussin de 3 000 € pour 3 500 € de besoin, 400 € de crypto sur 1 000 € mis de côté
const av = B.avis({ rev: 600000, libre: 20000, decouvert: 0, credits: 240000, coussin: 300000, besoin: 350000, moisCoussin: 3, prec: 20000, placRisque: 80000, epTot: 100000, logement: 180000, essentiels: 330000, plaisir: 90000, crypto: 40000, plac: 80000, famMax: { k: 'crypto', v: 40000 } });
const nv = Object.fromEntries(av.map(i => [i.id, i.niv]));
assert.deepEqual(nv, { plan: 'vert', decouvert: 'vert', endettement: 'rouge', coussin: 'rouge', ordre: 'orange', epargne: 'orange', logement: 'vert', essentiels: 'orange', plaisir: 'vert', crypto: 'rouge', diversif: 'vert' });
assert.equal(av.find(i => i.id === 'endettement').exces, 30000);
assert.equal(av.find(i => i.id === 'coussin').manque, 750000); assert.equal(av.find(i => i.id === 'coussin').delai, 38);
assert.equal(av.find(i => i.id === 'epargne').manque, 20000);
assert.deepEqual(B.priorites(av).map(i => i.id), ['endettement', 'coussin', 'crypto']);
// Capture bancaire : solde en tête ignoré, dates d'en-tête reprises, signes, libellés nettoyés
const capA = B.lireReleve('Compte courant\n1 254,32 €\nVENDREDI 28 NOVEMBRE\nCB CARREFOUR MARKET -148,10 €\nREMB MUTUELLE HARMONIE +90,00 €\nJEUDI 27 NOVEMBRE\nCB AMAZON PAYMENTS -1 029,99 €\nVIR SALAIRE ACME +3 250,00 €', '2026-11-29');
assert.deepEqual(capA.map(o => [o.date, o.sens, o.montant, o.libelle]), [['2026-11-28', 'sortie', 14810, 'Carrefour Market'], ['2026-11-28', 'entree', 9000, 'Remb Mutuelle Harmonie'], ['2026-11-27', 'sortie', 102999, 'Amazon Payments'], ['2026-11-27', 'entree', 325000, 'Salaire Acme']]);
const capB = B.lireReleve('28/11 Carte 27/11 LECLERC DRIVE - 86,45\n05/12 Retrait DAB MONTPELLIER - 40,00', '2026-11-29');
assert.deepEqual(capB.map(o => [o.date, o.montant, o.libelle]), [['2026-11-27', 8645, 'Leclerc Drive'], ['2025-12-05', 4000, 'Retrait Montpellier']]);
const capC = B.lireReleve("Aujourd'hui\nCARREFOUR CITY\n12,50 €\nHier\nVirement de M. Martin\n+ 25,00 €", '2026-11-29');
assert.deepEqual(capC.map(o => [o.date, o.sens, o.libelle]), [['2026-11-29', 'sortie', 'Carrefour City'], ['2026-11-28', 'entree', 'M. Martin']]);
// Capture réelle (libellés sur deux lignes, mentions d'état, solde en tête)
const capR = B.lireReleve('4 519,53€\nLundi 30 novembre 2026\nVir Inst Ou Mme Martin\n+90,00\nTolosa\nVir Virement Depuis\n-1000,00\nCompte Famille Beca\nVir Inst Leboucher Avocats -373,00\nHier\nOVHcloud Roubaix FR -1618 €\nAutorisation paiement en cours.\nJow Saint-Denis FR -148,10\nVendredi 27 novembre 2026\nVir Sepa Kinvent\n+5 707,66\nBiomecanique\nLes Potes D\'aure -15,00', '2026-11-29');
assert.deepEqual(capR.map(o => [o.date, o.sens, o.montant, o.libelle]), [['2026-11-30', 'entree', 9000, 'Ou Mme Martin Tolosa'], ['2026-11-30', 'sortie', 100000, 'Compte Famille Beca'], ['2026-11-30', 'sortie', 37300, 'Leboucher Avocats'], ['2026-11-28', 'sortie', 1618, 'Ovhcloud Roubaix Fr'], ['2026-11-28', 'sortie', 14810, 'Jow Saint-Denis Fr'], ['2026-11-27', 'entree', 570766, 'Kinvent Biomecanique'], ['2026-11-27', 'sortie', 1500, 'Les Potes D\'Aure']]);
const bx = (x, y, t, c = 90) => ({ text: t, confidence: c, bbox: { x0: x, x1: x + 40, y0: y, y1: y + 20 } });
assert.equal(B.lignesMots([bx(300, 52, '86,45'), bx(10, 50, 'LECLERC'), bx(260, 51, '-'), bx(0, 48, '©'), bx(10, 90, 'Hier')]), 'LECLERC - 86,45\nHier');
assert.equal(B.devineCat('Carrefour Market', 'sortie'), 'courses'); assert.equal(B.devineCat('Uber Eats', 'sortie'), 'sorties'); assert.equal(B.devineCat('Amazon Prime', 'sortie'), 'abonnements');
assert.equal(B.devineCat('Boulangerie Paul', 'sortie', { 'boulangerie paul': 'midi' }), 'midi'); assert.equal(B.devineCat('Mutuelle Harmonie', 'entree'), 'rembourse:sante'); assert.equal(B.devineCat('Remb achat Fnac', 'entree'), 'rembourse');
// Y arriver : 6 000 de revenus, 2 700 prélevés, 2 000 de quotidien → 1 300 possibles ; objectif 2 500 → 1 200 à trouver
const yo = B.planObjectif({ objectif: 250000, rev: 600000, prel: 270000, quot: 200000, postes: [{ cat: 'courses', base: 100000 }, { cat: 'midi', base: 34000 }, { cat: 'sorties', base: 20000 }, { cat: 'sante', base: 10000 }] });
assert.deepEqual([yo.capacite, yo.ecart, yo.trouve, yo.manque], [130000, 120000, 25000, 95000]);
assert.deepEqual(yo.pistes.map(p => [p.cat, p.gain]), [['courses', 10000], ['midi', 10000], ['sorties', 5000]]);
const yo2 = B.planObjectif({ objectif: 100000, rev: 600000, prel: 270000, quot: 200000, postes: [{ cat: 'courses', base: 100000 }] });
assert.deepEqual([yo2.ecart, yo2.pistes.length], [0, 0]);
const yo3 = B.planObjectif({ objectif: 135000, rev: 600000, prel: 270000, quot: 200000, postes: [{ cat: 'courses', base: 100000 }, { cat: 'midi', base: 34000 }] });
assert.deepEqual(yo3.pistes.map(p => [p.cat, p.gain, p.cible]), [['courses', 5000, 95000]]);
// Vérifier avec le compte : 1 200 → 1 050 ; l'appli attendait +60 → 210 € sortis sans être notés
const vc = B.verifCompte({ sDebut: 120000, sFin: 105000, rev: 600000, entrees: 5000, prel: 270000, epargne: 100000, depenses: 229000 });
assert.deepEqual([vc.attendu, vc.reel, vc.ecart, vc.colle], [6000, -15000, -21000, false]);
assert.ok(B.verifCompte({ sDebut: 0, sFin: 6000, rev: 600000, prel: 270000, epargne: 100000, depenses: 225000 }).colle);
assert.deepEqual(B.planObjectif({ objectif: 250000, rev: 600000, prel: 270000, quot: 190000, postes: [{ cat: 'courses', base: 90000, base0: 100000 }] }).pistes, []); // déjà baissé de 10 % : rien de plus

// Saisons : décembre ne gonfle pas le budget cadeaux de l'année, un dépassement de saison est signalé comme tel.
{
  const ops = [{ sens: 'sortie', categorie: 'cadeaux', montant: 30000, date: '2026-12-10' }, { sens: 'sortie', categorie: 'cadeaux', montant: 8000, date: '2026-11-10' }];
  const M = [{ start: '2026-12-01', next: '2027-01-01' }, { start: '2026-11-01', next: '2026-12-01' }];
  const r = B.ajustements(ops, { cadeaux: 8000 }, M, ['cadeaux'], (k, s) => B.coefSaison(ops, k, s, M));
  assert.equal(r.length, 1); assert.equal(r[0].saison, true); assert.equal(r[0].prop, 8000); assert.equal(r[0].surplus, 22000);
  assert.equal(B.coefRepere('sorties', '2027-07-01'), 1.3); assert.equal(B.coefRepere('courses', '2027-03-01'), 1);
  // Un an d'historique : le coefficient vient des dépenses de la personne.
  const H = Array.from({ length: 13 }, (_, i) => { const d = new Date(2027, 11 - i, 1), s = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`, n = new Date(d.getFullYear(), d.getMonth() + 1, 1); return { start: s, next: `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-01` }; });
  const o2 = H.map(m => ({ sens: 'sortie', categorie: 'cadeaux', montant: m.start.endsWith('-12-01') ? 20000 : 5000, date: m.start }));
  const c = B.coefSaison(o2, 'cadeaux', '2027-12-01', H.slice(1));
  assert.ok(c > 2.5 && c < 3.5, 'coefficient tiré de l\'historique : ' + c);
}
// Remboursement rattaché à un poste : déduit du poste et des dépenses, pas compté en rentrée.
{
  const m = { start: '2026-12-01', next: '2027-01-01' };
  const ops = [{ sens: 'sortie', categorie: 'sante', montant: 6000, date: '2026-12-02' }, { sens: 'entree', categorie: 'rembourse', pour: 'sante', montant: 4000, date: '2026-12-05' }, { sens: 'entree', categorie: 'rembourse', montant: 1000, date: '2026-12-05' }];
  assert.equal(B.depCat(ops, 'sante', m), 2000);
  const c = B.chiffreDuMois({ rev: 300000, prel: 100000, epargne: 50000, ops, today: '2026-12-07' });
  assert.equal(c.depenses, 2000); assert.equal(c.entrees, 1000); assert.equal(c.reste, 150000 + 1000 - 2000);
}
// Avances : hors quotidien tant qu'attendues ; leur remboursement n'est pas un revenu ; perdue, le reste revient.
{
  const base = { rev: 300000, prel: 100000, epargne: 50000, today: '2026-12-09' };
  const av = { sens: 'sortie', categorie: 'sorties', montant: 6000, date: '2026-12-03', avance: 'Julien' };
  assert.equal(B.chiffreDuMois({ ...base, ops: [av] }).depenses, 0);
  const r = { sens: 'entree', categorie: 'rembourse', montant: 4000, avM: 4000, date: '2026-12-08' };
  assert.equal(B.chiffreDuMois({ ...base, ops: [{ ...av, rendu: 4000 }, r] }).entrees, 0);
  assert.equal(B.chiffreDuMois({ ...base, ops: [{ ...av, rendu: 4000, perdu: true }, r] }).depenses, 2000);
  assert.ok(B.avOuverte({ ...av, rendu: 4000 }) && !B.avOuverte({ ...av, rendu: 6000 }));
}
// Invitations à Pépite Cagnotte : rares, jamais sans enfants, jamais si l'appli enfants sert déjà.
{
  const x = { today: '2027-02-10', depuis: '2027-01-02', enfants: true, etat: {} }, inv = o => B.invitation({ ...x, ...o });
  assert.deepEqual(inv({}), { id: 'enfants', nouveau: true });
  assert.equal(inv({ enfants: false }), null); assert.equal(inv({ dejaCagnotte: true }), null); assert.equal(inv({ depuis: '2027-02-08' }), null);
  assert.equal(inv({ poche: true }).id, 'poche');
  assert.equal(inv({ today: '2027-01-08' }).id, 'etrennes-2026'); assert.equal(inv({ today: '2027-12-27' }).id, 'etrennes-2027'); assert.equal(inv({ today: '2027-09-01' }).id, 'rentree-2027');
  const vu = { id: 'enfants', d: '2027-02-10', vus: { enfants: '2027-02-10' } };
  assert.deepEqual(inv({ today: '2027-02-15', etat: vu }), { id: 'enfants', nouveau: false });
  assert.equal(inv({ today: '2027-02-15', etat: { ...vu, fin: true } }), null, 'fermée : elle ne revient pas');
  assert.equal(inv({ today: '2027-02-20', poche: true, etat: vu }), null, 'silence entre deux invitations');
  assert.equal(inv({ today: '2027-03-28', poche: true, etat: vu }).id, 'poche');
  assert.equal(inv({ today: '2027-09-01', etat: { ...vu, stop: true } }), null, '« Ne plus me le proposer » est définitif');
  assert.equal(inv({ today: '2028-09-01', etat: { d: '2028-01-01', fin: true, vus: { a: 1, b: 1, c: 1, d: 1, e: 1, f: 1 } } }), null);
}
// Analyse de l'historique : pourquoi un poste change, et les faits du mois.
{
  const o = (date, categorie, e, x = {}) => ({ sens: 'sortie', date, categorie, montant: Math.round(e * 100), ...x });
  const nov = { start: '2026-11-01', next: '2026-12-01' }, dec = { start: '2026-12-01', next: '2027-01-01' };
  assert.deepEqual(B.periodeAvant(dec, '2026-12-25', '2026-11-01'), { start: '2026-11-01', next: '2026-11-26', entier: false });
  assert.equal(B.periodeAvant(dec, '2027-01-03', '2026-11-01').entier, true);
  assert.equal(B.periodeAvant(dec, '2026-12-25', '2026-11-28'), null, 'mois précédent incomplet : pas de comparaison');
  assert.equal(B.periodeAvant({ start: '2027-03-01', next: '2027-04-01' }, '2027-03-31', '').next, '2027-03-01');
  const A = [o('2026-11-03', 'sorties', 26), o('2026-11-10', 'sorties', 26)], C = n => Array.from({ length: n }, (_, i) => o(`2026-12-0${i + 1}`, 'sorties', 24));
  let w = B.pourquoi([...A, ...C(4)], 'sorties', dec, nov);
  assert.equal(w.cause, 'nombre'); assert.equal(w.ecart, 4400); assert.equal(w.parNombre + w.parPrix, w.ecart);
  w = B.pourquoi([...A, o('2026-12-02', 'sorties', 40), o('2026-12-03', 'sorties', 42)], 'sorties', dec, nov); assert.equal(w.cause, 'prix'); assert.equal(w.parNombre, 0);
  w = B.pourquoi([...A, ...C(2), o('2026-12-09', 'sorties', 120)], 'sorties', dec, nov); assert.equal(w.cause, 'grosse'); assert.equal(w.op.montant, 12000);
  assert.equal(B.pourquoi([...A, ...C(2)], 'sorties', dec, nov).sens, 'pareil');
  w = B.pourquoi([...A, o('2026-12-02', 'sorties', 90), { sens: 'entree', pour: 'sorties', categorie: 'rembourse', montant: 5000, date: '2026-12-04' }], 'sorties', dec, nov);
  assert.equal(w.ecart, -1200); assert.equal(w.cause, undefined, 'remboursement : pas de prix moyen');
  const f = B.faitsDuMois([...A, ...C(3), o('2026-12-05', 'courses', 100), o('2026-12-06', 'imprevu', 300), o('2026-12-07', 'logement', 900, { recurrenceId: 'r' })], dec, { today: '2026-12-10', depuis: '2026-11-01' });
  assert.equal(f.total, 47200, 'les prélèvements ne comptent pas'); assert.equal(f.premier.k, 'imprevu'); assert.equal(f.hors[0].k, 'imprevu'); assert.equal(f.ecart, 12000, 'sans l\'imprévu'); assert.equal(f.sansDepense, 5); assert.equal(f.jour, undefined);
  assert.equal(B.faitsDuMois([], dec, { today: '2026-12-10' }).premier, null);
}
// Provision automatique : versée le jour dit, jamais en plus d'un versement coché.
{
  const r = { id: 'v', sens: 'sortie', montant: 50000, jour: 5, categorie: 'provision' }, dec = { start: '2026-12-01', next: '2027-01-01' }, jan = { start: '2027-01-01', next: '2027-02-01' };
  const ops = [{ recurrenceId: 'v', occ: '2026-12-01', date: '2026-12-01', montant: 50000 }];
  assert.equal(B.verseAuto(r, ops, dec, '2027-01-01'), 0, 'déjà coché en décembre, même si le jour a changé');
  assert.equal(B.verseAuto(r, ops, jan, '2027-01-01'), 0); assert.equal(B.verseAuto(r, ops, jan, '2027-01-05'), 50000);
  assert.equal(B.verseAuto({ ...r, jour: 1 }, [], jan, '2027-01-01'), 50000);
  assert.equal(B.coche(r, ops, dec), ops[0]); assert.equal(B.coche(r, ops, jan), null);
  assert.equal(B.verseAuto(r, [{ ...ops[0], montant: 0 }], dec, '2027-01-01'), 0, 'noté « pas ce mois-ci »');
}
// Cadeaux de l'année : toujours assez de côté pour ce qui peut être préparé, et jamais de versement démesuré.
{
  const P = [{ id: 'l', l: 'Léo', j: 14, mo: 3, a: 6000 }, { id: 'o', l: 'Lou', j: 20, mo: 1, a: 4000, f: 2000 }, { id: 'z', l: 'Zoé', j: 29, mo: 2, n: 18000, a: 6000 }];
  assert.deepEqual(B.evtCadeaux(P, '2027-01-01', '2028-01-01').map(e => e.d), ['2027-01-20', '2027-02-28', '2027-03-14', '2027-12-25']);
  assert.equal(B.evtCadeaux(P, '2028-02-01', '2028-03-01')[0].d, '2028-02-29');
  const p = B.planCadeaux(P, { today: '2027-01-01', depart: '2027-01-01', jour: 5 });
  assert.equal(p.an, 36000); assert.equal(p.n, 3000); assert.deepEqual(p.evts.map(e => e.manque), [3000, 3000, 3000, 0]);
  assert.equal(B.planCadeaux(P, { today: '2027-01-01', depart: '2027-01-01', jour: 5, c0: 9000 }).evts.every(e => !e.manque), true);
  assert.equal(B.planCadeaux([], { today: '2027-01-01', depart: '2027-01-01' }).an, 0);
  // Mille foyers au hasard : avec le même montant chaque mois, plus rien ne manque après la première année.
  let g = 5; const R = n => (g = g * 16807 % 2147483647) % n;
  for (let t = 0; t < 1000; t++) {
    const Q = Array.from({ length: 1 + R(5) }, (_, i) => ({ id: 'p' + i, l: 'P', j: 1 + R(28), mo: 1 + R(12), a: R(9) * 1000, f: R(4) * 1500, n: R(9) * 1000 })), today = B.addDays('2027-01-01', R(365)), jour = 1 + R(28), c0 = R(3) ? 0 : R(20) * 1000;
    let k = B.debutMois(today); if (Number(today.slice(8)) > jour) k = B.moisSuivant(k);
    const q = B.planCadeaux(Q, { today, depart: k, jour, c0 }); if (!q.an) continue;
    let c = c0; const E = B.evtCadeaux(Q, today, B.addDays(today, 1400)), prevu = Object.fromEntries(q.evts.map(e => [e.k, e.manque]));
    for (let d = today; d < B.addDays(today, 1400); d = B.addDays(d, 1)) {
      if (d >= k && Number(d.slice(8)) === jour) c += q.n;
      for (const e of E.filter(x => x.d === d)) { const m = Math.max(0, e.m - c); c = Math.max(0, c - e.m); if (e.k in prevu) assert.equal(m, prevu[e.k], `annoncé, essai ${t}`); if (d >= B.addDays(today, 400)) assert.equal(m, 0, `il manque ${m} le ${d}, essai ${t}`); }
    }
  }
}
console.log('ok, tous les tests passent');
