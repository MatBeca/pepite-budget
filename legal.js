// Politique de confidentialité de C'est Pépite Épargne, accessible sans compte (#confidentialite).
export const PRIVACY_VERSION = '2027-01-01';

export function privacyHTML({ contact, back }) {
  const mail = `<a href="mailto:${contact}">${contact}</a>`;
  return `<button class="backlink" data-act="${back}">‹ Retour</button>
<article class="legal"><p class="kicker">Vos données</p><h2>Confidentialité</h2>
<p class="lead">C'est Pépite Épargne garde le strict nécessaire pour tenir votre budget. Pas de connexion à votre banque, pas de publicité, pas de revente, pas de pistage.</p>

<h3>Qui est responsable ?</h3>
<p>Matthieu Becamel, créateur de C'est Pépite, est responsable du traitement de vos données. Pour toute question ou demande : ${mail}.</p>

<h3>Ce que l'appli enregistre</h3>
<p><b>Votre compte</b> : une adresse e-mail et un mot de passe, conservé chiffré par Google. C'est le même compte que celui de l'appli enfants C'est Pépite, si vous l'utilisez aussi.</p>
<p><b>Votre budget</b> : ce que vous saisissez vous-même. Vos revenus et vos charges régulières, les dépenses et rentrées notées, leur catégorie, leur date et une note facultative, le solde de votre compte courant que vous indiquez, le montant de votre épargne disponible que vous déclarez, vos réglages (jour de paie, répartition des enveloppes, épargne prévue) et votre progression dans l'escalier. Vos 50 dernières actions sont aussi gardées, avec ce qu'elles ont changé, pour que vous puissiez les annuler. L'appli n'a jamais accès à vos comptes bancaires et ne vous demande ni nom de banque, ni numéro de compte. Si vous importez une capture d'écran de votre banque, elle est lue sur votre téléphone, n'est envoyée nulle part et n'est pas conservée : seules les opérations que vous validez sont enregistrées, comme une saisie, ainsi que les corrections de catégorie que vous faites (les premiers mots du libellé et la catégorie choisie), pour mieux classer la fois suivante.</p>
<p><b>Les cadeaux de l'année</b>, si vous les préparez dans l'appli : le prénom, le jour et le mois d'anniversaire des personnes que vous ajoutez, et vos montants. Ceux de vos enfants sont repris de Pépite Cagnotte si vous l'utilisez, sans l'année de naissance. Ils servent seulement à répartir la dépense sur l'année et à vous la rappeler.</p>
<p><b>Foyer commun</b>, si vous en créez ou en rejoignez un : ses membres voient son plan et ses dépenses, avec le prénom de qui les a notées. Votre espace perso reste visible de vous seul, y compris pour le créateur de l'appli. Une invitation contient le prénom de qui invite et expire au bout de 48 heures ; vous pouvez quitter le foyer commun à tout moment.</p>
<p><b>Les soldes de votre compte courant</b>, si vous choisissez de les noter le 1er du mois : seulement le montant, pour vérifier au point du mois que vos notes collent à votre compte. Jamais de nom de banque ni de numéro de compte.</p>
<p><b>Les notifications, si vous les activez</b> : l'adresse d'abonnement de votre téléphone, vos préférences et les messages que votre téléphone prépare pour les semaines à venir (le nom et le montant d'une échéance, le point du mois), ainsi que la date de votre dernière saisie pour le petit rappel. Ils servent uniquement à vous les envoyer à l'heure dite ; vous pouvez les couper à tout moment dans les réglages.</p>
<p><b>Des repères d'usage</b> : par semaine, le nombre d'ouvertures et de saisies, les jours d'utilisation, la façon dont la saisie a été faite (bouton, raccourci ou capture), les journées sans dépense déclarées, la version de l'appli, son installation sur l'écran d'accueil et le nombre de membres du foyer. Aucun montant, aucune opération ni aucun libellé n'en fait partie, et le contenu de votre espace n'est jamais consulté. Ils servent uniquement à améliorer l'appli et à décider de son évolution, sans nom ni adresse e-mail dans les analyses. Vous pouvez les désactiver dans les réglages.</p>
<p><b>Vos avis</b> : les messages envoyés depuis « Donner mon avis », avec la date et la version de l'appli.</p>
<p><b>Sur votre téléphone seulement</b> : le thème, le mode discret et le code d'accès. Ils ne nous sont jamais envoyés.</p>

<h3>Pourquoi</h3>
<p>Pour vous fournir le service que vous avez demandé : tenir votre budget et le retrouver sur vos appareils. Et, dans notre intérêt légitime, pour mesurer globalement ce qui marche dans l'appli. Aucune donnée ne sert à faire de la publicité, à établir un profil commercial ou à vous proposer un produit financier, et aucune n'est vendue.</p>

<h3>Information, pas conseil</h3>
<p>L'appli vous aide à organiser votre budget et donne des informations générales sur l'épargne. Elle ne fournit pas de conseil en investissement : pour une recommandation adaptée à votre situation, adressez-vous à un conseiller immatriculé à l'ORIAS.</p>

<h3>Où sont les données</h3>
<p>Vos données sont stockées par Google Firebase dans un centre de données situé à Paris. Le service de connexion de Google peut traiter l'adresse e-mail hors de l'Union européenne, dans le cadre des clauses contractuelles types de la Commission européenne. L'appli est hébergée par GitHub, qui reçoit, comme tout hébergeur, l'adresse IP des visiteurs.</p>

<h3>Combien de temps</h3>
<p>Tant que vous utilisez l'appli. Quand vous supprimez vos données Pépite Épargne, elles sont effacées immédiatement et définitivement. Des données restées inactives pendant trois ans sont supprimées, après un e-mail de prévenance.</p>

<h3>Vos droits</h3>
<p>Vous pouvez à tout moment consulter, corriger, exporter ou supprimer vos données, et vous opposer aux statistiques d'usage, depuis les réglages de l'appli ou par e-mail : ${mail}. Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir la CNIL (<a href="https://www.cnil.fr/fr/plaintes" target="_blank" rel="noopener">cnil.fr</a>).</p>

<h3 id="suppression">Supprimer vos données</h3>
<p>Dans l'appli : Réglages, puis « Supprimer mes données Pépite Épargne ». Tout votre budget est effacé aussitôt. Votre compte de connexion est conservé, car il peut aussi servir à l'appli enfants ; pour le supprimer entièrement, utilisez l'appli enfants ou écrivez-nous.</p>
<p>Sans l'appli : écrivez à ${mail} depuis l'adresse du compte. La suppression est faite sous 30 jours au plus tard, et nous vous la confirmons.</p>

<h3>Cookies</h3>
<p>Aucun cookie publicitaire ni traceur. Le stockage local du téléphone sert seulement à garder vos réglages et votre connexion.</p>

<p class="soft small">Mise à jour le 1er janvier 2027.</p>
</article>`;
}
