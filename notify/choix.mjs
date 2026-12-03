// Choix de la notification à envoyer pour un compte, à un instant donné. Pur et testable : aucune lecture de base ici.
// Règles : au plus une notification par jour (20 h d'écart), jamais la nuit, un message en retard de plus de 6 h est abandonné,
// rappel de saisie le soir si rien n'a été noté depuis 3 jours, au plus une fois par semaine.
const H = 3600e3, J = 24 * H;
const ORDRE = { echeances: 0, point: 1, rappel: 2 };

// Heure de Paris (0 à 23) et date AAAA-MM-JJ pour un instant donné.
export function paris(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return { h: +p.hour, d: `${p.year}-${p.month}-${p.day}` };
}
const jours = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / J);

export function choisir(n, now) {
  const prefs = n.prefs || {};
  if (!prefs.on) return null;
  const { h, d } = paris(now);
  if (h < 8 || h >= 21) return null;
  if (n.dernier && now - n.dernier < 20 * H) return null;
  const envoyes = n.envoyes || {}, dus = [];
  for (const items of Object.values(n.plans || {})) for (const it of items || []) {
    if (!it || envoyes[it.id] || prefs[it.kind] === false) continue;
    if (it.at <= now && it.at > now - 6 * H) dus.push(it);
  }
  dus.sort((x, y) => (ORDRE[x.kind] ?? 9) - (ORDRE[y.kind] ?? 9) || x.at - y.at);
  if (dus.length) return dus[0];
  if (prefs.rappel !== false && h >= 19 && n.lastNote && jours(n.lastNote, d) >= 3 && (!n.dernierRappel || now - n.dernierRappel > 6 * J))
    return { id: `rappel-${d}`, kind: 'rappel', title: 'Une dépense à noter ?', body: 'Dix secondes suffisent pour garder votre reste du mois à jour.', url: './?add=1' };
  return null;
}
