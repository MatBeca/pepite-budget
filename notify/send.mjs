// Envoi des notifications de Pépite Épargne. Lancé par GitHub Actions toutes les heures en journée.
// Les messages sont préparés par le téléphone de chacun (notifs/{uid}.plans) : la tâche ne lit jamais le contenu des foyers.
import admin from 'firebase-admin';
import webpush from 'web-push';
import { choisir } from './choix.mjs';

const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT || '{}');
if (!sa.project_id) { console.error('Secret FIREBASE_SERVICE_ACCOUNT manquant.'); process.exit(1); }
admin.initializeApp({ credential: admin.credential.cert(sa) });
const db = admin.firestore();

// Mêmes clés que l'appli enfants (même projet Firebase).
const keys = await db.doc('config/pushPrivate').get();
if (!keys.exists) { console.log('Clés des notifications pas encore créées : rien à faire.'); process.exit(0); }
const { publicKey, privateKey } = keys.data();
webpush.setVapidDetails('mailto:' + (process.env.CONTACT || 'contact@pepite.app'), publicKey, privateKey);

const now = Date.now(), J = 864e5;
const comptes = await db.collection('notifs').get();
let n = 0, envoyes = 0;
for (const c of comptes.docs) {
  const data = c.data(), msg = choisir(data, now);
  if (!msg) continue;
  n++;
  const url = (msg.url || './') + ((msg.url || './').includes('?') ? '&' : '?') + 'n=' + msg.kind;
  const apps = await c.ref.collection('appareils').get();
  let ok = 0;
  for (const s of apps.docs) {
    const { endpoint, keys } = s.data();
    try { await webpush.sendNotification({ endpoint, keys }, JSON.stringify({ title: msg.title, body: msg.body, url, tag: msg.kind }), { TTL: 6 * 3600, urgency: 'normal' }); ok++; }
    catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) await s.ref.delete(); // abonnement expiré ou retiré
      else console.error('Envoi refusé', c.id.slice(0, 6), e.statusCode || e.message);
    }
  }
  envoyes += ok;
  // Mémoire des envois (60 jours), pour ne jamais renvoyer le même message.
  const garde = Object.fromEntries(Object.entries(data.envoyes || {}).filter(([, t]) => now - t < 60 * J));
  // update remplace la carte entière : les vieux envois disparaissent, les préférences et le planning restent.
  await c.ref.update({ envoyes: { ...garde, [msg.id]: now }, dernier: now, ...(msg.kind === 'rappel' ? { dernierRappel: now } : {}) }).catch(e => console.error(e.message));
}
console.log(`Comptes : ${comptes.size}, messages : ${n}, notifications envoyées : ${envoyes}.`);
process.exit(0);
